/* The new round ending in the REAL app (decision 0088): Pop Party with three players through "Finished!", the blur and rise, the count-up, the reveal and the buttons,
   as stills and a short mp4 (no sound); a team game's ending (Sky Painter), a lone player's, and a mid-play still showing the HUD without numbers.
   The page's clock is moved by hand (two 60 Hz frames per picture, 30 pictures a second), as tools/pop-party-round-end.mjs does, and the scripted bodies
   (tools/playtest) keep moving after the round, so the avatars on the stands copy them. The pictures are the game's own (balloons, avatars): never the camera's.
     cd app && npx vite --port 5191 --strictPort &   then
     node tools/results-stage-shots.mjs [--out ../docs/round-end/real] [--only main|team|solo|hud] [--no-video] [--w 1920 --h 1080]
   Needs ffmpeg for the video. */
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/round-end/real'));
const ONLY = opt('only', 'all'), VIDEO = !argv.includes('--no-video');
const VW = +opt('w', 1920), VH = +opt('h', 1080);
mkdirSync(OUT, { recursive: true });

const VIRTUAL = () => {
  let now = 1000, id = 1; const timers = new Map(); let rafs = [];
  let a = 1; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.7e12 + now;
  window.setTimeout = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(0, +ms || 0), r, every: 0 }); return i; };
  window.setInterval = (fn, ms = 0, ...r) => { const i = id++; timers.set(i, { fn, at: now + Math.max(1, +ms || 0), r, every: Math.max(1, +ms || 0) }); return i; };
  window.clearTimeout = window.clearInterval = (i) => { timers.delete(i); };
  window.requestAnimationFrame = (cb) => { const i = id++; rafs.push([i, cb]); return i; };
  window.cancelAnimationFrame = (i) => { rafs = rafs.filter(r => r[0] !== i); };
  window.__pump = (frames = 1) => {
    for (let f = 0; f < frames; f++){
      now += 1000 / 60;
      for (;;){ let best = null, bi = 0; for (const [i, t] of timers) if (t.at <= now && (!best || t.at < best.at || (t.at === best.at && i < bi))){ best = t; bi = i; } if (!best) break; if (best.every) best.at += best.every; else timers.delete(bi); try { best.fn(...best.r); } catch (e) { console.error(e); } }
      const run = rafs; rafs = []; for (const [, cb] of run){ try { cb(now); } catch (e) { console.error(e); } }
    }
  };
};

const b = await launch();

/* one round of one game, from a fresh page, driven to the end. what(rig) takes the pictures. */
async function round({ id, lineup, seed = 1, what }){
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(URL + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(({ seed, lineup, id }) => window.__ptm.start({ lineup, seed, id }), { seed, lineup, id });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const rig = {
    p, pump,
    secs: await p.evaluate(() => window.__game().secs),
    clock: () => p.evaluate(() => window.__round().t),
    mode: () => p.evaluate(() => window.__mode()),
    /* the stage's own time (seconds since it began), or null before it is up */
    stageT: () => p.evaluate(() => { const s = window.__scene && window.__scene(); return s && s.run ? s.run.t : null; }),
    stageTimes: () => p.evaluate(() => window.__scene().run.times),
    to: async (t) => { for (let g = 0; g < 900; g++){ const left = t - await rig.clock(); if (left <= 0.0001) return; await pump(Math.max(1, Math.min(120, Math.floor(left * 60) - 1))); } },
    /* one 1/30 s picture step: the bodies move, the page's clock moves two frames */
    tick: async () => { await p.evaluate(() => { if (window.__mode() === 'results') window.__ptm.live(1 / 30); }); await pump(2); },
    toStage: async (t) => { for (let g = 0; g < 2000; g++){ const s = await rig.stageT(); if (s != null && s >= t) return; await rig.tick(); } },
    shot: async (name) => { await p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 86 }); console.log('still', name, 'game', (await rig.clock()).toFixed(2), 'mode', await rig.mode(), 'stage', await rig.stageT()); },
  };
  try { await what(rig); } finally { await p.close(); }
}

/* the three-player Pop Party: the long run, with the video */
if (ONLY === 'all' || ONLY === 'main') await round({ id: 'pop-party', lineup: '3m', what: async (r) => {
  const ROUND = r.secs;
  await r.to(ROUND - 2); await r.pump(1);
  const dir = mkdtempSync(join(tmpdir(), 'rs-end-'));
  let n = 0, tm = null;
  const frame = async () => { if (VIDEO) await r.p.screenshot({ path: join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 88 }); };
  /* the last two seconds, Finished! and its hold (nothing but pumping: the game's own step moves the bodies) */
  const wants = [[ROUND + 1.2, 'r1-finished']];
  for (let g = 0; g < 4000 && (await r.mode()) !== 'results'; g++){
    const t = await r.clock(); await frame();
    if (wants.length && t >= wants[0][0]) await r.shot(wants.shift()[1]);
    await r.pump(2);
  }
  /* the stage: a picture a 1/30 s */
  tm = await r.stageTimes();
  const marks = [[0.5, 'r2-blur-rise'], [tm.countStart + 1.6, 'r3-counting'], [tm.countStart + 3.0, 'r4-two-left'], [tm.reveal + 1.9, 'r5-winner'], [tm.buttonsDone + 0.2, 'r6-buttons']];
  const end = tm.buttonsDone + 2.0;
  for (let g = 0; g < 4000; g++){
    const s = await r.stageT(); if (s == null || s >= end) break;
    await frame();
    if (marks.length && s >= marks[0][0]) await r.shot(marks.shift()[1]);
    await r.tick();
  }
  if (VIDEO){
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-an', join(OUT, 'pop-party-ending.mp4')]);
    console.log('video', n, 'frames');
  }
  rmSync(dir, { recursive: true, force: true });
} });

/* a team game: Sky Painter with three players (one shared stand, "We did it!") */
if (ONLY === 'all' || ONLY === 'team') await round({ id: 'sky-painter', lineup: '3m', what: async (r) => {
  await r.to(r.secs - 1); await r.pump(1);
  for (let g = 0; g < 4000 && (await r.mode()) !== 'results'; g++) await r.pump(2);
  const tm = await r.stageTimes();
  await r.toStage(tm.reveal + 1.9); await r.shot('r7-team');
} });

/* one player alone: Pop Party ("Great job!") */
if (ONLY === 'all' || ONLY === 'solo') await round({ id: 'pop-party', lineup: '1c', what: async (r) => {
  await r.to(r.secs - 1); await r.pump(1);
  for (let g = 0; g < 4000 && (await r.mode()) !== 'results'; g++) await r.pump(2);
  const tm = await r.stageTimes();
  /* (the avatar copies the child: the wrists' heights through the camera now, over a second) */
  const wr = () => r.p.evaluate(() => { const q = window.__pose.players[0]; return q.present && q.lm ? [q.lm[15].y, q.lm[16].y].map(v => +v.toFixed(2)) : null; });
  const seen = []; for (let k = 0; k < 8; k++){ await r.toStage(1.0 + k * 0.15); seen.push(await wr()); }
  console.log('wrists over the stage', JSON.stringify(seen));
  await r.toStage(tm.reveal + 1.9); await r.shot('r8-solo');
} });

/* any other games, for a look at what shows behind the stage (--only games --games rocket-race,keep-it-up): the reveal of a two-player round, one still each (g-<id>.jpg) */
if (ONLY === 'games') for (const id of (opt('games', '') || '').split(',').filter(Boolean)) await round({ id, lineup: '3m', what: async (r) => {
  await r.to(Math.max(0, r.secs - 1)); await r.pump(1);
  for (let g = 0; g < 4000 && (await r.mode()) !== 'results'; g++) await r.pump(2);
  const tm = await r.stageTimes();
  await r.toStage(tm.reveal + 1.9); await r.shot('g-' + id);
} });

/* mid-play: the HUD with faces only (three players) */
if (ONLY === 'all' || ONLY === 'hud') await round({ id: 'pop-party', lineup: '3m', what: async (r) => {
  await r.to(53); await r.pump(2); await r.shot('r0-play-hud');
} });

await b.close();
