/* Stills of the BUILT weekly gifts (decisions 0106, 0107), from the real app: docs/gifts-built/. Capture only; nothing in the app changes.
     node tools/gifts-built-shots.mjs [--only home,home-more,round,unwrap,wardrobe,wear,glasses] [--out ../docs/gifts-built]   (run from app/)
   home      b1-home-gifts      Home the first time the app opens in a new week: the gifts row at the very top
   round     b2-present-round   a real Pop Party round, a present floating in at a calm moment, a child's hand orb under it (the shell draws it)
   unwrap    b3-unwrap-burst, b4-unwrap-pose   the unwrap after the results, played by the real page (the burst, then Cubo in the item)
   wardrobe  b5-wardrobe        Customise Cubo, opened from Cubo's face in the profile sheet
   wear      b6-how-to-play-four-items, b7-results-stands   a child wearing four items on How to play and on the results stands
   home-more more/m3-home-row   the gifts row with three of the second library's items (bunny ears, a snorkel mask, butterfly wings)
   glasses   b8-glasses         the three pairs of glasses at the new height on every face the kit draws (a canvas page: tools/gifts-built.html)
   Uses vite on port 6411 and a temp Orlis Server with a faked family (docs/screens-mock/world.mjs), and the page's own virtual clock for the rounds. Playwright: PLAYWRIGHT_PATH or /opt/node-tools. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { launch } from './draw-common.mjs';
import { startWorld, appPage, VW, VH, BASE } from '../../docs/screens-mock/world.mjs';
import { VIRTUAL } from '../../docs/screens-mock/virtual.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/gifts-built'))), only = opt('only', '').split(',').filter(Boolean), Q = 90;
const want = (k) => !only.length || only.includes(k);
mkdirSync(OUT, { recursive: true });
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const shot = async (p, name) => { const f = join(OUT, name); await p.screenshot({ path: f, type: 'jpeg', quality: Q }); console.log(name, Math.round(statSync(f).size / 1024) + ' KB'); };

/* a real round of Pop Party on the page's virtual clock, as docs/screens-mock/pause.mjs does; resolves to the page once GO has happened */
async function round(b, w, { lineup = '4m', seed = 3, current = 'Mia', howTo = null } = {}){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const fam = w.fam(w.profile(current).id);
  await ctx.addInitScript(({ fam }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, { fam: await currentFam(w, current) });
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
  /* (How to play is up now: a caller may dress the children and take its still) */
  if (howTo){ for (let g = 0; g < 70; g++) await tick(); await howTo(p, pump, tick); }
  for (let g = 0; g < 4000; g++){ const s = await start(); if (!s || s.went) break; await tick(); }
  return { p, ctx, pump };
}
let famCache = null;
async function currentFam(w, current){
  const me = await w.api('GET', '/api/me', null, w.TOKEN);
  const f = w.fam(me.profiles.find(p => p.name === current).id); f.household = me.household; f.profiles = me.profiles; return f;
}

async function main(){
  const w = await startWorld(), b = await launch();
  try {
    const owner = (m, p, body) => w.api(m, p, body, w.TOKEN);
    /* this week's featured: Pop Party (built in) and Beat Bounce (a Store game this family has not got) */
    await owner('POST', '/api/featured/1', { id: 'pop-party' }); await owner('POST', '/api/featured/2', { id: 'beat-bounce' }); await owner('POST', '/api/featured/3', { id: 'rocket-race' });
    const gifts = await owner('GET', '/api/gifts');
    console.log('gifts', JSON.stringify(gifts.gifts.map(g => [g.item, g.game])));

    if (want('home')){
      const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
      await p.waitForTimeout(800);
      console.log('rows', await p.evaluate(() => [...document.querySelectorAll('.hsec')].map(s => s.querySelectorAll('.htile').length)));
      await shot(p, 'b1-home-gifts.jpg');
      await ctx.close();
    }
    /* the second library (tools/gifts-more-shots.mjs makes m1, m2 and m4): the real Home with three of the new items in this week's gifts row (the server's answer for GET /api/gifts is bent to say them) */
    if (want('home-more')){
      mkdirSync(join(OUT, 'more'), { recursive: true });
      const NEW = [['bunny-ears', 'hat'], ['snorkel-mask', 'face'], ['butterfly-wings', 'back']];
      const route = (ctx) => ctx.route(/\/api\/gifts$/, async (r) => { const res = await r.fetch(), j = await res.json(); j.gifts = j.gifts.map((g, i) => ({ ...g, item: NEW[i][0], slot: NEW[i][1] })); await r.fulfill({ response: res, json: j }); });
      const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED, route });
      await p.waitForTimeout(800);
      await shot(p, 'more/m3-home-row.jpg');
      await ctx.close();
    }
    /* canvas stills (tools/gifts-built.html, served by vite): the glasses on a sweep of faces, and four items at once */
    if (want('glasses') || want('four')){
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
      const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', String(e).slice(0, 200)));
      for (const [k, name] of [['glasses', 'b8-glasses.jpg'], ['four', 'b6-four-items.jpg']]){
        if (!want(k)) continue;
        await p.goto(BASE + 'tools/gifts-built.html?frame=' + k); await p.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
        await shot(p, name);
      }
      await ctx.close();
    }

    /* the wardrobe, opened the way a child opens it: Cubo's face, then the face in the profile sheet */
    if (want('wardrobe')){
      for (const g of gifts.gifts) await owner('POST', '/api/wardrobe/unlock', { item: g.item });
      const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
      await p.evaluate(async () => {
        const { account } = await import('/src/services/account.js'), gf = await import('/src/services/gifts.js');
        /* (the stills show a family some weeks in: the owner's six, not just this week's three) */
        account.set({ household: { ...account.state.household, wardrobe: ['party-hat', 'sun-hat', 'star-glasses', 'bow-tie', 'beanie', 'round-glasses', 'cowboy-hat'] } });
        const mia = account.state.profiles.find(x => x.name === 'Mia');
        await gf.wear(mia.id, { face: 'star-glasses', neck: 'bow-tie' });
      });
      await p.click('.hme'); await p.waitForTimeout(500);
      await shot(p, 'b5a-profile-sheet.jpg');
      await p.click('.hsface-btn'); await p.waitForTimeout(900);
      await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
      await shot(p, 'b5-wardrobe.jpg');
      await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(500);
      console.log('worn after OK', JSON.stringify(await p.evaluate(() => document.querySelector('.wardrobe').__wardrobe.worn)));
      await shot(p, 'b5b-wardrobe-wearing.jpg');
      await ctx.close();
    }

    /* children wearing things on How to play and on the results stands (the crew knows who is who: the line-up's answer is set by hand) */
    if (want('wear')){
      const dress = async (p) => p.evaluate(async () => {
        const { account } = await import('/src/services/account.js'), gf = await import('/src/services/gifts.js'), { ACCESSORIES } = await import('/src/toolbox/accessories.js');
        account.set({ household: { ...account.state.household, wardrobe: ACCESSORIES.map(a => a.id) } });
        const ids = account.state.profiles.map(x => x.id);
        const sets = [{ hat: 'party-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' }, { hat: 'chef-hat', face: 'round-glasses' }, { hat: 'beanie', neck: 'scarf', back: 'cape' }];
        for (let i = 0; i < 3; i++){ await gf.wear(ids[i], sets[i]); window.__crew.set(i, ids[i]); }
      });
      const { p, ctx, pump } = await round(b, w, { lineup: '4m', seed: 3, howTo: async (p, pump, tick) => { await dress(p); for (let g = 0; g < 40; g++) await tick(); await shot(p, 'b6a-how-to-play-items.jpg'); } });
      await p.evaluate(() => window.__game && 0);
      for (let i = 0; i < 400 && (await p.evaluate(() => window.__mode())) !== 'results'; i++) await pump(60 * 2);
      for (let i = 0; i < 300 && !(await p.evaluate(() => { const s = window.__scene(); return s && s.run && s.run.buttonsOn; })); i++) await pump(30);
      await pump(30);
      await shot(p, 'b7a-results-stands-items.jpg');
      await ctx.close();
    }

    if (want('round') || want('unwrap')){
      const { p, ctx, pump } = await round(b, w, { lineup: '4m', seed: 3 });
      const gs = () => p.evaluate(() => { const g = window.__gift(); return { state: g.run ? g.run.state : null, pop: g.pop, pending: !!g.pending, unwrap: g.unwrap ? g.unwrap.t : null, mode: window.__mode() }; });
      /* play on, a few frames at a time, until the present floats in */
      let st = await gs();
      for (let i = 0; i < 400 && !(st.state === 'in'); i++){ await pump(30); st = await gs(); if (st.pop) break; }
      console.log('present state', JSON.stringify(st));
      if (want('round')){
        /* a moment later, so it has floated in and hangs by a hand */
        for (let i = 0; i < 12 && (await gs()).state === 'in'; i++) await pump(10);
        await p.evaluate(() => { const g = window.__gift(); if (g.run && g.run.state === 'in'){ g.run.age = 3; } });
        await shot(p, 'b2-present-round.jpg');
      }
      if (want('unwrap')){
        /* it pops by itself (a hand reaches it, else it drifts to one); the round goes on to its results, and the unwrap comes after them */
        let k = 0, u = await gs();
        for (; k < 400 && !(u.unwrap != null); k++){ await pump(60); u = await gs(); }
        console.log('unwrap?', JSON.stringify(u), 'after', k, 's');
        for (let i = 0; i < 200 && (await gs()).unwrap < 0.55; i++) await pump(4);
        await shot(p, 'b3-unwrap-burst.jpg');
        for (let i = 0; i < 400 && (await gs()).unwrap < 3.4; i++) await pump(4);
        await shot(p, 'b4-unwrap-pose.jpg');
        for (let i = 0; i < 600 && (await gs()).unwrap != null; i++) await pump(10);
        console.log('after unwrap', JSON.stringify(await gs()), 'buttons', await p.evaluate(() => { const s = window.__scene(); return s && s.run ? s.run.buttonsOn : null; }));
        await pump(60);
        await shot(p, 'b7-results-after-unwrap.jpg');
      }
      await ctx.close();
    }
  } finally { await b.close(); await w.stop(); }
}
await main();
