/* "See it in a game" for the server's asset review page (/assets): real frames of the games, made with the playtest rig (the same seed, the
   page's clock moved by hand), written to server/src/assets-scenes.gen.js as JPEGs in base64.
     - every art slot (ui/art-slots.js), in each of its versions and in today's code art: the frame of a game that draws it, at a moment it is
       on screen, with only that slot switched (the Art picker's own switch: setPick), so the versions can be compared in place;
     - one frame of each game the drawn 2D assets come from (assets-catalogue.gen.js), for their "see it in a game".
       cd app && node tools/asset-scenes.mjs [--only apple-catch,pop-party]
   Starts vite on port 5793 itself and stops it afterwards. Playwright as the other tools find it (PLAYWRIGHT_PATH or /opt/node-tools).
   Make it again when a slot gains or loses a version (the page shows no "in a game" for a version it has no frame of: nothing breaks). */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..');
const OUT = resolve(repo, 'server/src/assets-scenes.gen.js'), PORT = 5793;
process.env.DRAW_URL = `http://127.0.0.1:${PORT}/`;
const { launch, URL } = await import('./draw-common.mjs');
const argv = process.argv.slice(2), only = (() => { const i = argv.indexOf('--only'); return i < 0 ? null : argv[i + 1].split(','); })();

/* when a slot is on screen (seconds into the round; the games' own timelines); any other slot is shot at 9 s, in the first game that uses it
   (assets-media.gen.js says which) */
const WHEN = { 'apple-catch': { 'bluebird-up': 13.2, 'bluebird-down': 13.2, 'squirrel-run': 38, butterfly: 65.5, 'apple-grey': 80, apple: 80 },
  'leaf-pile': { 'squirrel-run': 36.5, 'leaf-pile': 72, leaf: 13 } };
const { MEDIA } = await import('../../server/src/assets-media.gen.js');
const MOMENTS = {};
for (const a of MEDIA.filter(a => a.id.startsWith('art.') && a.from.length)){
  const slot = a.id.slice(4), game = a.from[0], at = (WHEN[game] || {})[slot] || 9;
  ((MOMENTS[game] ||= {})[at] ||= []).push(slot);
}
for (const g of Object.keys(MOMENTS)) MOMENTS[g] = Object.entries(MOMENTS[g]).map(([t, l]) => [+t, l]).sort((x, y) => x[0] - y[0]);
const STILL_AT = { 'pop-party': 30, 'keep-it-up': 32, 'sky-painter': 40, 'stack-it-high': 45, 'sleepy-bear': 40, 'save-the-harvest': 20, peekaboo: 20 };

const { CATALOGUE } = await import('../../server/src/assets-catalogue.gen.js');
const { GAME_NAMES } = await import('../../server/src/assets-media.gen.js');
const stillGames = [...new Set(CATALOGUE.flatMap(a => a.from))].filter(g => GAME_NAMES[g]);

const VIRTUAL_PATCH = () => { window.__shotMode = true; };
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
const shots = {}, notes = [];
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(URL)).ok) break; } catch {}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch();
  const open = async (id) => {
    const p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => notes.push(`${id}: ${e.message.slice(0, 160)}`));
    const { readFileSync } = await import('node:fs');
    const common = readFileSync(resolve(here, 'draw-common.mjs'), 'utf8');
    const virt = /const VIRTUAL = (\(\) => \{[\s\S]*?\n\};)/.exec(common)[1].replace(/;$/, '');
    await p.addInitScript(`(${virt})(); (${VIRTUAL_PATCH})()`);
    await p.goto(URL + '?fx=0&splash=0&art=ai');
    const pump = (n) => p.evaluate((n) => window.__pump(n), n);
    for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
    await p.waitForTimeout(1200);
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__slots = await import('/src/ui/art-slots.js'); });
    const started = p.evaluate(({ id }) => window.__ptm.start({ lineup: '2m', seed: 1, id }), { id });
    let ok = false;
    for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true, () => 'fail'), new Promise(r => setTimeout(() => r(false), 0))])){ ok = true; break; } }
    if (!ok || (await started.catch(() => null)) === null) throw new Error('round did not start');
    for (let i = 0; i < 2000 && (await p.evaluate(() => window.__mode())) !== 'play'; i++) await pump(6);
    /* (time is the page's clock, run frame by frame from GO, as the round really plays: the count-in, the HUD and the moments all follow it) */
    const t = () => p.evaluate(() => (window.__round() && window.__round().t) || 0);
    return { p, pump, to: async (secs) => { for (let i = 0; i < 2000 && (await t()) < secs - 0.25; i++) await pump((await t()) < secs - 1 ? 30 : 4); } };
  };
  const shot = async (p) => (await p.screenshot({ type: 'jpeg', quality: 72 })).toString('base64');

  for (const [game, list] of Object.entries(MOMENTS)){
    if (only && !only.includes(game)) continue;
    let g;
    /* (one more try: the dev server can reload the page the first time it bundles a module) */
    try { g = await open(game); } catch { try { g = await open(game); } catch (e){ notes.push(`${game}: ${e.message}`); continue; } }
    const slots = await g.p.evaluate(() => Object.fromEntries(Object.entries(window.__slots.SLOTS)));
    for (const [at, names] of list){
      await g.to(at);
      for (const slot of names){
        if (!slots[slot]) continue;
        const key = (v) => `${game}|${slot}|${v}`;
        for (const v of ['code', ...slots[slot]]){
          if (shots[`*|${slot}|${v}`]) continue;     /* (a slot two games draw: the first game's frame) */
          await g.p.evaluate(([s, v]) => window.__setPick(s, v), [slot, v]);
          await g.p.waitForTimeout(350); await g.pump(4);
          shots[key(v)] = await shot(g.p); shots[`*|${slot}|${v}`] = true;
        }
        await g.p.evaluate((s) => window.__setPick(s, null), slot);
        await g.p.waitForTimeout(200);
      }
    }
    await g.p.close();
    console.log('done', game);
  }
  for (const game of stillGames){
    if (only && !only.includes(game)) continue;
    let g;
    try { g = await open(game); await g.to(STILL_AT[game] || 25); await g.pump(2); shots[`${game}|*|*`] = await shot(g.p); console.log('still', game); }
    catch (e){ notes.push(`${game}: ${e.message}`); }
    if (g) await g.p.close();
  }
  await b.close();
} finally { vite.kill(); }

const keys = Object.keys(shots).filter(k => !k.startsWith('*|')).sort();
writeFileSync(OUT, `/* GENERATED FILE: do not edit by hand. Made by app/tools/asset-scenes.mjs (cd app && node tools/asset-scenes.mjs) on ${new Date().toISOString().slice(0, 10)}.
   "See it in a game" on the asset review page (server/src/assets.js): JPEG frames of the games, keyed 'game|slot|version' (an art slot in one of
   its versions, or 'code' for today's code art) and 'game|*|*' (one frame of a game, for the drawn assets it uses). */
export const SCENES = {
${keys.map(k => `  '${k}': '${shots[k]}'`).join(',\n')}
};
`);
console.log(`wrote ${OUT.replace(repo + '/', '')}: ${keys.length} frames, ${(statSync(OUT).size / 1048576).toFixed(1)} MB`);
if (notes.length) console.log('notes:\n  ' + notes.join('\n  '));
