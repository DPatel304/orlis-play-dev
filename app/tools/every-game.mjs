#!/usr/bin/env node
/* Play Home and every game for a moment, on the real page in headless Chromium, and keep a picture of each (the safeguards, 2026-12-13).

   Usage (from app/):  node tools/every-game.mjs --out <folder> [--only id,id] [--jobs 3] [--play ms] [--laptop]

   For Home, the All games page and each game in GAMES and LABS: a fresh page, on a stopped clock with a seeded Math.random (so the same build
   draws the same picture every time), a scripted person standing in the middle; the game is started the way Home starts it, played through
   How to play and GO, then for 3 seconds. Writes <folder>/<id>.png and <folder>/report.json:
     { at, targets: [{ id, name, kind, ok, reached, errors, ms, flat }] }
   ok: it reached its moment with no page error or console error, and the picture is not one flat colour.
   ms: real milliseconds from start to the picture (the work a game's frames take; compared with main's by tools/games-check.mjs).
   Never fails by itself: tools/games-check.mjs judges. Needs Playwright with Chromium (as the tests do). */
import fs from 'node:fs';
import path from 'node:path';
import { startCuboRig } from '../test/harness/cubo-rig.mjs';
import { flatShare } from '../test/harness/picture-diff.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(arg('out', 'every-game'));
const ONLY = arg('only', '') ? arg('only').split(',') : null;
const JOBS = Number(arg('jobs', 3));
const PLAY_MS = Number(arg('play', 3000));        /* (page time played after GO: 3 s on a PR, longer at night) */
fs.mkdirSync(OUT, { recursive: true });

const rig = await startCuboRig();
const report = { at: new Date().toISOString(), targets: [] };

/* run the page's clock until fn() is true, in 100 ms steps; false if it never is within `limit` ms of page time */
async function runUntil(s, fn, limit){
  for (let t = 0; t <= limit; t += 100){ if (await s.page.evaluate(fn).catch(() => false)) return true; await s.run(100); }
  return false;
}
const atHome = () => window.__mode && window.__mode() === 'menu';

async function one(t){
  const t0 = Date.now(), r = { id: t.id, name: t.name, kind: t.kind, ok: false, reached: false, errors: [], ms: 0, flat: 0 };
  let s;
  try {
    /* (a game in 3D is played on a smaller screen: without a graphics card each of its frames costs by the pixel, and a 3D game at 1280 x 720
       takes minutes; its pictures are compared at the same size on main) */
    /* (Home and All games with reduced motion: Home's waving Cubo and the lit tile's cover move with the time that has passed since Home
       was built, which on a stopped clock still depends on how fast its pictures decoded on the real one; with reduced motion they stand
       still, so the same build draws the same Home every time - 2026-12-13, after the bento Home) */
    s = await rig.open({ stayHome: true, clock: true, laptop: process.argv.includes('--laptop'), reduced: t.kind !== 'game', ...(t.in3d ? { w: 640, h: 360 } : { w: 1280, h: 720 }) });
    if (!(await runUntil(s, atHome, 30000))) throw new Error('Home never opened');
    if (t.kind === 'home'){ await s.run(2500); r.reached = true; }
    else if (t.kind === 'page'){ await s.page.evaluate(() => window.__go.toAll()); await s.run(2500); r.reached = await s.page.evaluate(() => window.__mode() === 'all'); }
    else {
      await s.page.evaluate(async (id) => { const m = await import('/src/games/index.js'); window.__go.toGame(m.byId(id)); }, t.id);
      /* (a game with a song picker, Glow Beats: the first song, its own, is picked as a child would by waving at it; a game whose phones are
         optional, the phone camera test: Start on the join card is pressed with no phone; nobody is there to put a hand up, 0285: OK, once How to play is over) */
      r.reached = await runUntil(s, () => { if (window.__mode() === 'songs'){ const sc = window.__scene(); if (sc && sc.pick) sc.pick(); }
        const st = window.__start(); if (st && st.t >= (st.waitAt ?? Infinity)) window.__join()?.start();
        if (window.__mode() === 'join') document.querySelector('.joinstart')?.click(); return window.__mode() === 'play' && !!window.__round() && !window.__start(); }, 60000);
      /* (from GO, the same random numbers every time, however many the frames before it used) */
      if (r.reached){ await s.page.evaluate(() => { let x = 777; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }); await s.run(PLAY_MS); }
      else r.errors.push(`never got past How to play and GO (now on ${await s.page.evaluate(() => window.__mode())})`);
    }
    /* (the fonts and pictures the page asked for are in before its picture is taken: they arrive on the real clock, and a slower machine would
       otherwise catch a word in the fallback font or a cover not yet drawn) */
    await Promise.race([new Promise(r => setTimeout(r, 10000)), s.page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.addEventListener('load', r); i.addEventListener('error', r); })));
      /* (and any CSS move or fade still running - they run on the real clock too - has ended, so a busy machine doesn't catch a page a pixel mid-slide) */
      await Promise.all(document.getAnimations().filter(a => a.effect && a.effect.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
    }).catch(() => {})]);
    await s.run(200);
    const file = path.join(OUT, `${t.id}.png`);
    await s.page.screenshot({ path: file });
    r.flat = Math.round((await flatShare(rig.browser, file)) * 1000) / 1000;
    /* (one flat colour can be a page caught mid-fade - CSS fades run on the real clock, and a busy machine is slow: a second look, a moment later) */
    if (r.flat > 0.97){
      await new Promise(res => setTimeout(res, 1500)); await s.run(500);
      await s.page.screenshot({ path: file });
      r.flat = Math.round((await flatShare(rig.browser, file)) * 1000) / 1000;
    }
    if (r.flat > 0.97) r.errors.push('the picture is one flat colour');
  } catch (e) { r.errors.push('could not play it: ' + String(e.message || e).split('\n')[0]); }
  if (s) r.errors.push(...s.errors.map(e => e.split('\n').slice(0, 3).join(' | ')));
  r.ms = Date.now() - t0;
  r.ok = r.reached && r.errors.length === 0;
  if (s) await s.ctx.close().catch(() => {});
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${t.id.padEnd(22)} ${String(r.ms).padStart(6)} ms${r.errors.length ? '  ' + r.errors[0] : ''}`);
  return r;
}

try {
  /* the list, from the catalogue itself */
  const s = await rig.open({ stayHome: true });
  const games = await s.page.evaluate(async () => { const m = await import('/src/games/index.js'); return [...m.GAMES, ...m.LABS].map(g => ({ id: g.id, name: g.name })); });
  await s.ctx.close();
  const targets = [{ id: 'home', name: 'Home', kind: 'home' }, { id: 'all-games', name: 'All games', kind: 'page' }, ...games.map(g => ({ ...g, kind: 'game' }))]
    .filter(t => !ONLY || ONLY.includes(t.id));
  /* (games drawn in 3D take far longest in a headless browser, which has no graphics card. They are played ONE AT A TIME on a lane of their own,
     the other games share the remaining lanes: a 3D game's time then never depends on which other heavy games happen to be running beside it,
     so a game added to or removed from the catalogue cannot make another 3D game look slower (2026-12-15: Pop Party 3D's removal did, to Summer Sandbox)) */
  const in3d = (id) => { const d = path.join('src', 'games', id); return id.endsWith('-3d') || fs.existsSync(d) && fs.readdirSync(d).some(f => f.endsWith('.js') && /from ['"]three['"]|kit\/3d|kit3d/.test(fs.readFileSync(path.join(d, f), 'utf8'))); };
  for (const t of targets) t.in3d = in3d(t.id);
  const heavy = targets.filter(t => t.in3d), light = targets.filter(t => !t.in3d);
  const lane = async (q) => { while (q.length){ const t = q.shift(); report.targets.push(await one(t)); } };
  await Promise.all([lane(heavy), ...Array.from({ length: Math.max(1, JOBS - 1) }, () => lane(light))]);
  report.targets.sort((a, b) => targets.indexOf(targets.find(t => t.id === a.id)) - targets.indexOf(targets.find(t => t.id === b.id)));
} finally {
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  await rig.close();
}
const bad = report.targets.filter(t => !t.ok);
console.log(`${report.targets.length - bad.length} of ${report.targets.length} played cleanly${bad.length ? '; problems: ' + bad.map(t => t.id).join(', ') : ''}`);
