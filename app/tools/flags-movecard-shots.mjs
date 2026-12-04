/* Stills for decision 0109, from the real app: docs/flags-movecard/. Capture only; nothing in the app changes.
     node tools/flags-movecard-shots.mjs [--only home,wardrobe,cards] [--games a,b] [--out ../docs/flags-movecard]   (run from app/)
   home      f1-home-no-gifts       Home with the gifts hidden (FLAGS.GIFTS false): no gifts row
   wardrobe  f2-wardrobe-colours    Customise Cubo, opened from Cubo's face: only the colour row
   cards     f3-card-<game>-<n>     the first second after GO in Pop Party, Rocket Race, Keep It Up, Leaf Pile, Sky Painter, Ninja Course: the move card has slid in
   Same rig as tools/gifts-built-shots.mjs. */
import http from 'node:http';
import { dirname, resolve, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { launch } from './draw-common.mjs';
import { startWorld, appPage, VW, VH, BASE } from '../../docs/screens-mock/world.mjs';
import { VIRTUAL } from '../../docs/screens-mock/virtual.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(process.cwd(), opt('out', resolve(repo, 'docs/flags-movecard'))), only = opt('only', '').split(',').filter(Boolean), Q = 90;
const want = (k) => !only.length || only.includes(k);
mkdirSync(OUT, { recursive: true });
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const shot = async (p, name) => { const f = join(OUT, name); await p.screenshot({ path: f, type: 'jpeg', quality: Q }); console.log(name, Math.round(statSync(f).size / 1024) + ' KB'); };

/* a real round of Pop Party on the page's virtual clock, as docs/screens-mock/pause.mjs does; resolves to the page once GO has happened */
async function round(b, w, { lineup = '4m', seed = 3, current = 'Mia', howTo = null, id = 'pop-party' } = {}){
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const fam = w.fam(w.profile(current).id);
  await ctx.addInitScript(({ fam }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); } catch (e) {} }, { fam: await currentFam(w, current) });
  await ctx.addInitScript(() => { window.__TAURI__ = { core: { invoke: async (c) => { if (c === 'find_servers') return window.__servers || []; throw new Error('no ' + c); } } }; });
  await ctx.addInitScript('(' + VIRTUAL + ')()');
  const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 200)));
  await p.goto(BASE + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup', 'who'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu());
  await pump(30);
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ lineup, seed, id }) => window.__ptm.start({ lineup, seed, id }), { lineup, seed, id });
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
    await owner('POST', '/api/featured/1', { id: 'pop-party' }); await owner('POST', '/api/featured/2', { id: 'beat-bounce' }); await owner('POST', '/api/featured/3', { id: 'rocket-race' });
    if (want('home')){
      const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
      await p.waitForTimeout(800);
      console.log('rows', await p.evaluate(() => [...document.querySelectorAll('.hsec')].map(s => s.querySelectorAll('.htile').length)), 'gift tiles', await p.evaluate(() => document.querySelectorAll('.htile.gift').length));
      await shot(p, 'f1-home-no-gifts.jpg');
      await ctx.close();
    }
    if (want('wardrobe')){
      const { ctx, p } = await appPage(b, w, { current: 'Mia', played: PLAYED });
      await p.click('.hme'); await p.waitForTimeout(500);
      await p.click('.hsface-btn'); await p.waitForTimeout(900);
      console.log('swatches, tiles, boxes', await p.evaluate(() => [document.querySelectorAll('.wdsw').length, document.querySelectorAll('.wdtile').length, document.querySelectorAll('.wdbox').length]));
      await shot(p, 'f2-wardrobe-colours.jpg');
      await ctx.close();
    }
    if (want('cards')){
      for (const id of opt('games', 'pop-party,rocket-race,keep-it-up,leaf-pile,sky-painter,ninja-course').split(',')){
        try {
          const { p, ctx, pump } = await round(b, w, { id }); let k = 0;
          for (const n of (id === 'rocket-race' ? [20, 300, 300, 150, 60, 60] : [20, 40])){ await pump(n); await shot(p, `f3-card-${id}-${n}-${++k}.jpg`); }
          await ctx.close();
        } catch (e){ console.log('FAILED', id, String(e).slice(0, 200)); }
      }
    }
  } finally { await b.close(); await w.stop(); }
}
await main();
