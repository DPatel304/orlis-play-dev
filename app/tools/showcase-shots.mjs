#!/usr/bin/env node
/* The pictures for the games showcase site (site/): each game's cover and a few moments of real play, plus what the catalogue says about it.

   Usage (from app/):  node tools/showcase-shots.mjs --out ../site/media [--only id,id] [--jobs 3]

   Writes, per game in GAMES:  <out>/<id>/cover.jpg (the Home cover, title on), <out>/<id>/art.jpg (the same art, no title),
   <out>/<id>/shot-1.jpg .. shot-3.jpg (the real game, two scripted players, 3, 12 and 30 seconds after GO), and <out>/catalogue.json
   ({ id, name, blurb, moods, moves, unit, secs, endless, theme, stars }). Built like tools/every-game.mjs: the real page, a stopped clock and
   seeded random numbers, so the same build makes the same pictures. Capture only: nothing in the app changes. */
import fs from 'node:fs';
import path from 'node:path';
import { startCuboRig } from '../test/harness/cubo-rig.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', '../site/media'));
const ONLY = arg('only', '') ? arg('only').split(',') : null;
const JOBS = Number(arg('jobs', 3));
const MOMENTS = [3000, 12000, 30000];   /* page time after GO for each shot */
fs.mkdirSync(OUT, { recursive: true });

const rig = await startCuboRig();
async function runUntil(s, fn, limit){
  for (let t = 0; t <= limit; t += 100){ if (await s.page.evaluate(fn).catch(() => false)) return true; await s.run(100); }
  return false;
}
const atHome = () => window.__mode && window.__mode() === 'menu';
const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));

/* the catalogue and the covers, from one page */
async function catalogue(){
  const s = await rig.open({ stayHome: true });
  const list = await s.page.evaluate(async () => {
    const m = await import('/src/games/index.js'), menu = await import('/src/ui/menu.js'), cv = await import('/src/ui/cover-art.js');
    const out = [];
    for (const g of m.GAMES){
      const made = cv.drawCover({ id: g.id, name: g.name }, { w: 1280, h: 720 });
      const sq = cv.drawCover({ id: g.id, name: g.name }, { w: 720, h: 720 });
      out.push({
        id: g.id, name: g.name, blurb: menu.BLURB[g.id] || (g.store && g.store.blurb) || '', moods: g.moods || [], moves: g.moves || [],
        unit: g.unit || null, secs: g.secs || null, endless: !!g.endless, theme: menu.themeOf(g), stars: g.stars || null,
        cover: made ? made.cover.toDataURL('image/jpeg', 0.88) : null, art: made ? made.art.toDataURL('image/jpeg', 0.88) : null,
        square: sq ? sq.cover.toDataURL('image/jpeg', 0.88) : null
      });
    }
    return out;
  });
  await s.ctx.close();
  return list;
}

async function shots(g){
  const dir = path.join(OUT, g.id); fs.mkdirSync(dir, { recursive: true });
  const in3d = (() => { const d = path.join('src', 'games', g.id); return fs.existsSync(d) && fs.readdirSync(d).some(f => f.endsWith('.js') && /from ['"]three['"]|kit\/3d|kit3d/.test(fs.readFileSync(path.join(d, f), 'utf8'))); })();
  let s; const t0 = Date.now(), errs = [];
  try {
    s = await rig.open({ stayHome: true, clock: true, ...(in3d ? { w: 960, h: 540 } : { w: 1280, h: 720 }), person: { x: 0.38 } });
    await s.page.evaluate(() => window.__body.add(1, { x: 0.64, top: 0.38, span: 0.5 }));
    if (!(await runUntil(s, atHome, 30000))) throw new Error('Home never opened');
    await s.page.evaluate(async (id) => { const m = await import('/src/games/index.js'); window.__go.toGame(m.byId(id)); }, g.id);
    const ok = await runUntil(s, () => { if (window.__mode() === 'songs'){ const sc = window.__scene(); if (sc && sc.pick) sc.pick(); } const st = window.__start(); if (st && st.t >= (st.waitAt ?? Infinity)) window.__join()?.start(); return window.__mode() === 'play' && !!window.__round() && !window.__start(); }, 60000);
    if (!ok) throw new Error('never reached play');
    let at = 0;
    for (let k = 0; k < MOMENTS.length; k++){
      await s.run(MOMENTS[k] - at); at = MOMENTS[k];
      if (await s.page.evaluate(() => window.__mode() !== 'play').catch(() => true)) break;   /* the round ended (a short game): keep what we have */
      await s.page.screenshot({ path: path.join(dir, `shot-${k + 1}.jpg`), type: 'jpeg', quality: 86 });
    }
  } catch (e){ errs.push(String(e.message || e).split('\n')[0]); }
  if (s) await s.ctx.close().catch(() => {});
  console.log(`${errs.length ? 'FAIL' : 'ok  '} ${g.id.padEnd(22)} ${String(Date.now() - t0).padStart(7)} ms ${errs.join(' | ')}`);
}

try {
  const list = (await catalogue()).filter(g => !ONLY || ONLY.includes(g.id));
  for (const g of list){
    const dir = path.join(OUT, g.id); fs.mkdirSync(dir, { recursive: true });
    for (const k of ['cover', 'art', 'square']) if (g[k]){ save(path.join(dir, `${k}.jpg`), g[k]); delete g[k]; }
  }
  const prev = fs.existsSync(path.join(OUT, 'catalogue.json')) && ONLY ? JSON.parse(fs.readFileSync(path.join(OUT, 'catalogue.json'), 'utf8')) : [];
  const merged = ONLY ? [...prev.filter(p => !list.some(g => g.id === p.id)), ...list] : list;
  fs.writeFileSync(path.join(OUT, 'catalogue.json'), JSON.stringify(merged, null, 1));
  const q = [...list];
  await Promise.all(Array.from({ length: JOBS }, async () => { while (q.length) await shots(q.shift()); }));
} finally { await rig.close(); }
writeCatalogue(OUT);

/* media/catalogue.js, which the site loads with a plain script tag (so it opens from a file too): the catalogue, and how many shots each game has */
export function writeCatalogue(out){
  const list = JSON.parse(fs.readFileSync(path.join(out, 'catalogue.json'), 'utf8'));
  for (const g of list){
    g.shots = 0; while (fs.existsSync(path.join(out, g.id, `shot-${g.shots + 1}.jpg`))) g.shots++;
    /* (a game with no cover art of its own, Cubo's Board Game: its first moment of play stands in) */
    for (const k of ['cover', 'art', 'square']){ const f = path.join(out, g.id, `${k}.jpg`); if (!fs.existsSync(f) && g.shots) fs.copyFileSync(path.join(out, g.id, 'shot-1.jpg'), f); }
  }
  fs.writeFileSync(path.join(out, 'catalogue.js'), '/* made by app/tools/showcase-shots.mjs */\nwindow.CATALOGUE = ' + JSON.stringify(list, null, 1) + ';\n');
}
