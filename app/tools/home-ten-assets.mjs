/* gathers the real covers, art, avatars and theme pictures for the ten Home mock-ups: node tools/home-ten-assets.mjs OUTDIR */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch as browser } from './draw-common.mjs';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const PORT = 6197, base = `http://127.0.0.1:${PORT}/`;
const profiles = [{ id: 'p1', accountId: 'a', name: 'Leo' }, { id: 'p2', accountId: 'a', name: 'Mum' }];
const fam = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const PLAYED = { 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700, 'sky-painter': 600, 'ptero-flight': 500 };
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite'); await new Promise(r => setTimeout(r, 500)); }
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript(({ fam, played }) => { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.played', JSON.stringify(played)); }, { fam, played: PLAYED });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', String(e)));
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.waitForFunction(() => [...document.querySelectorAll('.screen.home .htile.game')].every(t => t.classList.contains('covered')), null, { timeout: 120000 });
  await p.waitForTimeout(3000);
  const data = await p.evaluate(async () => {
    const C = await import('/src/ui/covers.js'), T = await import('/src/ui/themes.js'), AM = await import('/src/ui/avatar-maker.js'), AA = await import('/src/ui/avatar-art.js');
    const sc = window.__scene(), seen = new Map();
    for (const t of sc.items){ const g = t.item.g; if (!g || seen.has(g.id)) continue;
      const sq = (t.el.style.backgroundImage.match(/url\("?(.*?)"?\)$/) || [])[1] || null;
      let wide = null, art = null; try { const m = C.makeCover({ id: g.id, name: g.name }, { w: 960, h: 540 }); if (m){ wide = m.cover.toDataURL('image/jpeg', .9); art = m.art.toDataURL('image/jpeg', .9); } } catch (e){}
      seen.set(g.id, { id: g.id, name: g.name, row: t.row, sq, wide, art, players: g.players || null, blurb: (g.store && g.store.blurb) || '' }); }
    const IX = await import('/src/games/index.js'), SQ = await import('/src/ui/squares.js');
    for (const g of [...IX.GAMES, ...IX.LABS]){ if (seen.has(g.id) || !C.hasArt(g.id) || /3d|25d/.test(g.id)) continue;
      let wide = null, art = null, sq = null;
      try { const m = C.makeCover({ id: g.id, name: g.name }, { w: 960, h: 540 }); if (m){ wide = m.cover.toDataURL('image/jpeg', .9); art = m.art.toDataURL('image/jpeg', .9); } } catch (e){}
      try { const m = C.makeCover(g, { w: 400, h: 400 }); if (m) sq = m.cover.toDataURL('image/jpeg', .9); } catch (e){}
      seen.set(g.id, { id: g.id, name: g.name, row: -1, sq, wide, art, labs: IX.LABS.includes(g) }); }
    const LK = await import('/src/ui/look.js');
    const outfit = {};
    for (const [k, extra] of Object.entries({ spring: { top: 'flower', outfit: 'overalls', outfitColour: 'touch.mint' }, winter: { top: 'beanie', extra: 'scarf', outfit: 'hoodie', outfitColour: 'touch.skyBlue' }, summer: { top: 'cap', extra: 'glasses' }, autumn: { top: 'beanie' } })){
      for (const pose of ['cheer', 'wave']){ const cv = document.createElement('canvas'); cv.width = 840; cv.height = 840; const c = cv.getContext('2d'); c.scale(2, 2);
        AA.body(c, 210, 408, 386, LK.normalizeLook({ colour: 'pink', ...extra }), 1.3, pose); outfit['pink-' + k + '-' + pose] = cv.toDataURL('image/png'); } }
    const themes = {};
    for (const n of ['spring', 'summer', 'autumn', 'winter']){ const cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; T.drawTheme(cv.getContext('2d'), 1920, 1080, n, { t: 0 }); themes[n] = cv.toDataURL('image/jpeg', .9); }
    const avatars = {};
    const { PARTS } = await import('/src/ui/look.js');
    for (const col of PARTS.colour){ for (const pose of ['stand', 'wave', 'cheer']){ const cv = AM.bodyOf({ look: { colour: col } }, 420, 420, pose); avatars[col + '-' + pose] = cv.toDataURL('image/png'); } }
    const faces = {}; for (const col of PARTS.colour){ const cv = AM.faceOf({ look: { colour: col } }, 160, { tile: false, bare: true }); faces[col] = cv.toDataURL('image/png'); }
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 840; const c = cv.getContext('2d'); AA.cuboFigure(c, 300, 820, 760, 'wave', 1.3); avatars['cubo-wave'] = cv.toDataURL('image/png');
    Object.assign(avatars, outfit);
    return { games: [...seen.values()], themes, avatars, faces, colours: PARTS.colour, rows: sc.rows.map(r => r.title || '') };
  });
  const save = (name, url) => { if (!url) return null; const m = url.match(/^data:image\/(\w+);base64,(.*)$/); if (!m){ return url; } const f = name + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]); writeFileSync(resolve(out, f), Buffer.from(m[2], 'base64')); return 'assets/' + f; };
  const man = { games: data.games.map(g => ({ ...g, sq: save('sq-' + g.id, g.sq), wide: save('wide-' + g.id, g.wide), art: save('art-' + g.id, g.art) })), themes: {}, avatars: {}, faces: {}, colours: data.colours, rows: data.rows };
  for (const [k, v] of Object.entries(data.themes)) man.themes[k] = save('theme-' + k, v);
  for (const [k, v] of Object.entries(data.avatars)) man.avatars[k] = save('av-' + k, v);
  for (const [k, v] of Object.entries(data.faces)) man.faces[k] = save('face-' + k, v);
  writeFileSync(resolve(out, 'manifest.json'), JSON.stringify(man, null, 1));
  console.log(man.games.map(g => [g.id, !!g.sq, !!g.wide, g.row].join(':')).join(' '), data.colours, data.rows);
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
