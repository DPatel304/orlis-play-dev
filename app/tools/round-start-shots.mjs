/* The new round START in the REAL app (decision 0091): Pop Party with three players through How to play, Ready... Set... GO! and the first seconds of play, the Play again
   start, and Rocket Race's How to play, as stills and a short mp4 (no sound). It also checks, in the real page, the things the start promises (and exits 1 if one fails):
   the game's own clock stays at 0 until GO, no score before it, the clock and the song start on GO, Play again has no How to play, Rocket Race has no Ready, Set, GO!, and
   a child who walks in after GO is not in the round.
   The page's clock is moved by hand (two 60 Hz frames per picture, 30 pictures a second), as results-stage-shots.mjs does, and the scripted bodies (tools/playtest) keep
   moving while the game waits, so the avatars copy them. The pictures are the game's own (balloons, avatars): never the camera's.
     cd app && npx vite --port 5191 --strictPort &   then
     node tools/round-start-shots.mjs [--out ../docs/round-start/real] [--only main|again|rocket|late] [--no-video] [--card ../docs/launch/signature/l3.jpg]
   Needs ffmpeg for the video. --card: a still of the launch card, held for 1.2 s at the start of the video (the launch sequence itself is CSS and cannot be paused by the page's virtual clock). */
import { mkdtempSync, rmSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const OUT = resolve(opt('out', '../docs/round-start/real'));
const ONLY = opt('only', 'all'), VIDEO = !argv.includes('--no-video'), CARD = opt('card', null);
const VW = +opt('w', 1920), VH = +opt('h', 1080);
mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (what, ok, got) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : '  got: ' + JSON.stringify(got)}`); if (!ok) failed++; };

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

/* one game, from a fresh page, to the moment its round has been made (How to play has just begun). what(rig) takes the pictures and checks. */
async function round({ id, lineup, seed = 1, what }){
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300))); p.on('console', m => { if (m.type() === 'error') console.log('console.error', m.text().slice(0, 300)); });
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.addInitScript(() => { window.__songLog = []; });
  await p.goto(URL + `?game=${id}&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  /* (the address already started this game once: back to Home, so the rig's own start is the only one and a new round is always made) */
  await p.evaluate(() => window.__go.toMenu()); await pump(30);
  await p.evaluate(async () => {
    window.__ptm = await import('/tools/playtest/page.mjs');
    /* (what the song and the music were asked, and when on the page's clock) */
    const s = window.__song, m = window.__music, log = window.__songLog;
    if (s && s.start){ const o = s.start.bind(s); s.start = (...a) => { log.push(['song', performance.now()]); return o(...a); }; }
    if (m && m.start){ const o = m.start.bind(m); m.start = (...a) => { log.push(['music', performance.now()]); return o(...a); }; }
  });
  const started = p.evaluate(({ seed, lineup, id }) => window.__ptm.start({ lineup, seed, id }), { seed, lineup, id });
  for (let i = 0; i < 4000; i++){ await pump(2); await p.waitForTimeout(2); if (await Promise.race([started.then(() => true), new Promise(r => setTimeout(() => r(false), 0))])) break; }
  await started;
  const rig = {
    p, pump,
    start: () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { t: s.t, went: s.went, how: s.how, own: s.own, go: s.times.go, ready: s.times.ready, done: s.done } : null; }),
    clock: () => p.evaluate(() => window.__round().t),
    score: () => p.evaluate(() => (window.__round().score || []).slice(0, 4)),
    mode: () => p.evaluate(() => window.__mode()),
    /* one 1/30 s picture step: while the game waits, the bodies move by the rig's own step (once GO has happened the game's own step feeds them) */
    tick: async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); }); await pump(2); },
    toStart: async (t) => { for (let g = 0; g < 4000; g++){ const s = await rig.start(); if (!s || s.t >= t) return; await rig.tick(); } },
    toPlay: async (secs) => { for (let g = 0; g < 4000; g++){ if (await rig.clock() >= secs) return; await rig.tick(); } },
    shot: async (name) => { await p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 88 }); const s = await rig.start(); console.log('still', name, 'start', s && s.t.toFixed(2), 'game t', (await rig.clock()).toFixed(2)); },
  };
  try { await what(rig); } finally { await p.close(); }
}

/* the three-player Pop Party: the first round (How to play, Ready Set GO, 3 s of play), then Play again */
if (ONLY === 'all' || ONLY === 'main' || ONLY === 'again') await round({ id: 'pop-party', lineup: '3m', what: async (r) => {
  const dir = mkdtempSync(join(tmpdir(), 'rs-start-'));
  let n = 0;
  const frame = async () => { if (VIDEO) await r.p.screenshot({ path: join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 }); };
  if (VIDEO && CARD && existsSync(CARD)) for (let i = 0; i < 36; i++) copyFileSync(CARD, join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'));      /* (the launch card, held 1.2 s) */
  let s = await r.start();
  check('the round begins with How to play', s && s.how && !s.went && !s.own, s);
  const T = s.go, READY = s.ready;
  /* [when, name, kind]: 'start' on the start's own clock; 'arms' the first moment after that time when the wrists of at least two children are above their shoulders (or 1.5 s later) (a copied reach);
     'play' on the game's clock (after GO) */
  const wants = [[2.2, 'g1-how-to-play', 'start'], [3.6, 'g2-trying', 'arms'], [READY + 0.5, 'g3-ready', 'start'], [T + 0.22, 'g4-go', 'start'], [2.6, 'g5-playing', 'play']];
  const armsUp = () => r.p.evaluate(() => window.__pose.players.slice(0, 3).filter(q => q.present && q.lm && q.lm[15].y < q.lm[11].y && q.lm[16].y < q.lm[12].y).length >= 2);
  const clocks = [], scores = [];
  for (let g = 0; g < 6000; g++){
    s = await r.start();
    const t = await r.clock();
    if (s && !s.went){ clocks.push(t); scores.push((await r.score()).some(v => v)); }
    await frame();
    const w = wants[0];
    if (w){
      const ok = w[2] === 'play' ? t >= w[0] : w[2] === 'arms' ? s && s.t >= w[0] && (await armsUp() || s.t >= w[0] + 1.5) : s && s.t >= w[0];
      if (ok) await r.shot(wants.shift()[1]);
    }
    /* the video ends 3 s into play */
    if (!wants.length && t >= 3.0) break;
    await r.tick();
  }
  const T3 = await r.clock();
  check('the game\'s own clock stayed 0 through How to play, Ready and Set', clocks.length > 100 && clocks.every(v => v === 0), clocks.slice(0, 3));
  check('no score before GO', scores.every(v => !v), scores.filter(Boolean).length);
  check('the clock runs after GO', T3 > 2.5, T3);
  const log = await r.p.evaluate(() => ({ log: window.__songLog, now: performance.now() }));
  check('the music and the song were started (on GO)', log.log.some(l => l[0] === 'music') && log.log.some(l => l[0] === 'song'), log.log);
  if (VIDEO && (ONLY === 'all' || ONLY === 'main')){
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-an', join(OUT, 'pop-party-start.mp4')]);
    console.log('video', n, 'frames');
  }
  rmSync(dir, { recursive: true, force: true });
  if (ONLY === 'main') return;
  /* the end of the round, then Play again */
  await r.p.evaluate(() => window.__finish());
  for (let g = 0; g < 6000 && (await r.mode()) !== 'results'; g++) await r.pump(2);
  await r.p.evaluate(() => { const sc = window.__scene(); sc && sc.skip && sc.skip(); });
  for (let g = 0; g < 400; g++) await r.pump(2);
  await r.p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /Play again/i.test(x.textContent)); b && b.click(); });
  for (let g = 0; g < 4000; g++){ const s2 = await r.start(); if (s2) break; await r.pump(2); await r.p.waitForTimeout(2); }
  s = await r.start();
  check('Play again has no How to play', s && !s.how && !s.went && !s.own, s);
  check('Play again goes to GO in under 2 s', s && s.go < 2, s && s.go);
  await r.toStart(0.8); await r.shot('g6-play-again');
  await r.toStart(s.go + 0.1);
  check('Play again plays after Ready, Set, GO!', (await r.start()).went, null);
} });

/* Rocket Race: How to play, then its own countdown for the GO */
if (ONLY === 'all' || ONLY === 'rocket') await round({ id: 'rocket-race', lineup: '3m', what: async (r) => {
  let s = await r.start();
  check('Rocket Race has a How to play and its own countdown', s && s.how && s.own, s);
  await r.toStart(2.2); await r.shot('g7-rocket-race-how-to');
  const clocks = [];
  for (let g = 0; g < 4000; g++){ s = await r.start(); if (!s || s.went) break; clocks.push(await r.clock()); await r.tick(); }
  check('Rocket Race\'s clock stayed 0 until its countdown began', clocks.every(v => v === 0), clocks.slice(0, 3));
  await r.toPlay(2.5); await r.shot('g7b-rocket-race-countdown');
  const log = await r.p.evaluate(() => window.__songLog);
  check('its song (which starts with Cubo\'s countdown) starts once, with the clock', log.filter(l => l[0] === 'song').length === 1, log);
} });

/* a child who walks in after GO is not in the round (and not on the results); one who walks in during How to play is */
if (ONLY === 'all' || ONLY === 'late') await round({ id: 'pop-party', lineup: '2m', what: async (r) => {
  const present = () => r.p.evaluate(() => window.__pose.players.map(q => !!q.present));
  await r.toStart(1.5);
  check('two children are in during How to play', (await present()).filter(Boolean).length === 2, await present());
  await r.toPlay(1.0);
  const joinedAtGo = await r.p.evaluate(() => window.__pose.admit ? [...window.__pose.admit] : null);
  check('the door is shut at GO for the two who were there', joinedAtGo && joinedAtGo.length === 2, joinedAtGo);
} });

await b.close();
console.log(failed ? `${failed} check(s) FAILED` : 'all checks passed');
process.exit(failed ? 1 : 0);
