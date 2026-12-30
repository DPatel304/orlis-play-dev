/* Pterry Flight, a whole play-through for review (capture only: changes no app code).
     node tools/pterry-tour.mjs [--solo] [--duo] [--zoom]     (default: all three)
   Writes ../docs/pterry-tour/: solo/NN-tSS-label.jpg, duo/..., solo.mp4, sheet-solo*.jpg, solo-log.json, duo-log.json.
   How: the real app (vite) on a page whose clock is moved by hand (frame by frame, 30 fps of game time), the tools/playtest bodies standing in for the children
   with a Pterry brain of its own below (rests, spreads, wanders left and right, flaps, dives, chases rings), fed through the app's real tracker.
   One screenshot per 1/30 s of game time (jpeg q80, 1920x1080) is the video's frame; the stills are copies of those frames at chosen moments.
   "zoom": the Home tile zoom and cover, in real time, with the Orlis Server and a stub Windows shell (as screen-tour.mjs). */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { mkdirSync, mkdtempSync, writeFileSync, readdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), repo = resolve(app, '..'), OUT = resolve(repo, 'docs/pterry-tour');
const RAW = process.env.PT_RAW || join(tmpdir(), 'pterry-tour-raw');
const argv = process.argv.slice(2);
const want = (n) => !argv.some(a => /^--(solo|duo|zoom)$/.test(a)) || argv.includes('--' + n);
const VW = 1920, VH = 1080, VPORT = Number(process.env.PT_VITE || 6401), SPORT = Number(process.env.PT_SERVER || 47873);
const BASE = `http://127.0.0.1:${VPORT}/`, SERVER = `http://127.0.0.1:${SPORT}`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });

const vite = spawn('npx', ['vite', '--port', String(VPORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
const stopVite = () => { try { process.kill(-vite.pid); } catch (e) { /* gone */ } };
process.on('exit', stopVite);
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch (e) { /* not up */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
const b = await launch();
const errs = [];

/* ---------------------------------------------------------------- the page's hand-moved clock (as screen-tour.mjs; plus the real clock kept for timing) */
const VIRTUAL = () => {
  const realNow = performance.now.bind(performance); window.__realNow = realNow;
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

/* ---------------------------------------------------------------- the children's flying (runs in the page; replaces the playtest's wonder-chasing brain) */
const BRAIN_SETUP = () => {
  return (async () => {
    const rig = await import('/tools/playtest/rig.mjs');
    const A = rig.A, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    /* what each child does, by game second (the second child is the same story, shifted and a little different) */
    const PLAN = [
      /* [from, to, what, arg] */
      [0, 4.5, 'rest'], [4.5, 7, 'level'], [7, 17, 'wander', { amp: 0.5, per: 9 }], [17, 30, 'chase'],
      [30, 40, 'left'], [40, 44, 'level'], [44, 54, 'flap'], [54, 60, 'rest'], [60, 66, 'level'],
      [66, 74, 'right'], [74, 78, 'climb'], [78, 82, 'dive'], [82, 90, 'chase'], [90, 999, 'level']
    ];
    const SHIFT = [0, 11, 5, 17];
    const act = (ctx, p, now, dt) => {
      const g = ctx.inst; p.state = 'on';
      const t = (g.t + SHIFT[p.idx % 4]) % 96;
      const [, , what, arg] = PLAN.find(r => t >= r[0] && t < r[1]) || [0, 0, 'level'];
      const sh = p.J.shY, R = p.armLen * p.k;
      let bank = 0, pitch = 0;
      const lvl = clamp((2.8 - g.alt) * 0.5, -0.7, 0.7);
      if (what === 'rest'){ p.releaseHands(now); p.mem.bank = 0; return; }
      if (what === 'level'){ bank = Math.sin(now * 0.7 + p.idx) * 0.05; pitch = lvl; }
      else if (what === 'wander'){ bank = Math.sin(now * (6.28 / arg.per) + p.idx) * arg.amp; pitch = lvl; }
      else if (what === 'left'){ bank = -0.75; pitch = lvl * 0.6; }
      else if (what === 'right'){ bank = 0.75; pitch = lvl * 0.6; }
      else if (what === 'flap'){ bank = Math.sin(now * 0.5) * 0.15; pitch = Math.sin(now * 3.2 + p.idx) * 0.75; }
      else if (what === 'climb'){ bank = 0; pitch = 0.8; }
      else if (what === 'dive'){ bank = 0; pitch = -0.8; }
      else if (what === 'chase'){
        /* the wonder if one is waiting, else the nearest ring or fruit ahead, else drift */
        let tgt = null, bd = 1e9;
        for (const w of g.wonders){ if (w.got) continue; const d = Math.hypot(w.x - g.x, w.z - g.z); if (d < bd){ bd = d; tgt = w; } }
        if (!tgt) for (const q of g.treats){ if (q.got || g._ahead(q.x, q.z) < 2) continue; const d = Math.hypot(q.x - g.x, q.z - g.z); if (d < bd && d < 24){ bd = d; tgt = q; } }
        if (tgt){ const ang = Math.atan2(tgt.x - g.x, tgt.z - g.z) - g.head, a = Math.atan2(Math.sin(ang), Math.cos(ang)); bank = clamp(a * 1.6, -1, 1); const ta = tgt.alt != null ? tgt.alt : 2.6; pitch = clamp((ta - g.alt) * 0.6, -0.7, 0.7); }
        else { bank = Math.sin(now * 0.4 + p.idx) * 0.3; pitch = lvl; }
      }
      p.mem.bank = (p.mem.bank ?? 0) + (bank - (p.mem.bank ?? 0)) * Math.min(1, dt * 2);
      const s = p.torso() * 2.4, my = sh - pitch * s * 0.5 * 0.9, dy = p.mem.bank * s * 0.5;
      const lx = p.J.lSh.x - R * 0.97 / A, rx = p.J.rSh.x + R * 0.97 / A;
      p.L.goal(lx, clamp(my - dy / 2, sh - R * 0.98, sh + R * 0.98), now); p.R.goal(rx, clamp(my + dy / 2, sh - R * 0.98, sh + R * 0.98), now);
    };
    rig.BRAINS['ptero-flight'] = { act };
    window.__ptPlan = PLAN;
  })();
};

/* ---------------------------------------------------------------- one round, frame by frame */
const pad = (n, w) => String(n).padStart(w, '0');
async function playRound({ lineup, tag, stillEvery, video }){
  const frames = join(RAW, tag + '-frames'); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
  const stills = [];                                         /* { frame, t, label } */
  const log = { tag, lineup, events: [], sfx: [], samples: [], scenery: {}, perf: {} };
  const p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  p.on('pageerror', e => { errs.push(String(e)); console.log('pageerror', e.message.slice(0, 300)); });
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  await p.addInitScript(`(${VIRTUAL})()`);
  await p.goto(BASE + `?game=ptero-flight&splash=0`);
  const pump = (n) => p.evaluate((n) => window.__pump(n), n);
  for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
  await p.evaluate(() => window.__go.toMenu()); await pump(30);
  await p.evaluate(BRAIN_SETUP);
  await p.evaluate(async () => {
    window.__ptm = await import('/tools/playtest/page.mjs');
    window.__pf = await import('/src/games/ptero-flight/painted.js');
    const { sfx } = await import('/src/audio/sound.js'); window.__sfxlog = [];
    for (const k of Object.keys(sfx)) if (typeof sfx[k] === 'function' && !sfx[k].__w){ const f = sfx[k]; const w = function(...a){ try { window.__sfxlog.push([window.__round ? (window.__round() || {}).t : null, k]); } catch (e) { /* none */ } return f.apply(this, a); }; w.__w = true; sfx[k] = w; }
  });
  const started = p.evaluate(({ lineup }) => window.__ptm.start({ lineup, seed: 1, id: 'ptero-flight' }), { lineup });
  let n = 0, gameT = 0;
  const shotFrame = async () => { const f = join(frames, pad(n, 5) + '.jpg'); await p.screenshot({ path: f, type: 'jpeg', quality: 80 }); return n++; };
  const mark = (t, label) => { stills.push({ frame: n - 1, t, label }); };
  /* before the round: the start screens, on the hand-moved clock (a frame every 1/30 s of it) */
  let startedDone = false; started.then(() => { startedDone = true; });
  for (let i = 0; i < 4000 && !startedDone; i++){ await pump(2); await p.waitForTimeout(2); }
  await started;
  const secs = await p.evaluate(() => window.__game().secs);
  const startState = () => p.evaluate(() => { const s = window.__start && window.__start(); return s ? { t: s.t, went: s.went, go: s.times.go, ready: s.times.ready, set: s.times.set, cover: !!s.cover } : null; });
  const tick = async () => { await p.evaluate(() => { const s = window.__start && window.__start(); if ((!s || !s.went) || window.__mode() === 'results') window.__ptm.live(1 / 30); }); await pump(2); };
  /* the start: How to play, Ready, Set, GO. stills at each, a frame every 1/30 s for the video */
  const startMarks = [['howto', (s) => s.t >= 3.3 && !s.cover], ['ready', (s, T) => s.t >= T.ready + 0.25], ['set', (s, T) => s.t >= T.set + 0.25], ['go', (s, T) => s.t >= T.go + 0.22]];
  let sm = 0;
  for (let g = 0; g < 4000; g++){
    const s = await startState(); if (!s || s.went) break;
    await tick(); await shotFrame();
    if (sm < startMarks.length && startMarks[sm][1](s, s)){ mark(0, 'start-' + startMarks[sm][0]); sm++; }
  }
  /* the round */
  const seenFind = { n: 0 }, seenWonder = new Set(), seenText = new Set(), pending = [];
  let nextTick = 0, lastScenery = -99, lastSay = '', lastBumps = 0, lastGathered = 0, ten = false, tenLast = -99;
  const sceneryEver = {}, sceneryDone = new Set();
  const draws = [], steps = [];
  await p.evaluate(() => {   /* time the real cost of the game's own draw (the real clock, kept before the hand-moved one replaced it) */
    const inst = window.__round(); window.__drawMs = []; const d = inst.draw.bind(inst);
    inst.draw = function(c, W, H){ const t0 = window.__realNow(); const r = d(c, W, H); window.__drawMs.push(window.__realNow() - t0); return r; };
    const st = inst.step.bind(inst); window.__stepMs = []; inst.step = function(dt, W, H){ const t0 = window.__realNow(); const r = st(dt, W, H); window.__stepMs.push(window.__realNow() - t0); return r; };
  });
  let lastSecSample = -1;
  for (let g = 0; g < 20000; g++){
    await pump(2);
    const S = await p.evaluate(() => {
      const gm = window.__round(), pf = window.__pf; if (!gm) return null;
      const h = (() => { try { return gm.hud(); } catch (e) { return {}; } })();
      /* scenery now in view (the same cells the game draws): a lake / a dinosaur / a volcano */
      const sc = [];
      const ci = Math.floor(gm.x / pf.CELL), cj = Math.floor(gm.z / pf.CELL), R = Math.ceil(pf.FAR / pf.CELL);
      for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++){
        if (pf.hash(i, j, 1) > 0.4) continue;
        const k = pf.hash(i, j, 4); const kind = k < 0.07 ? 'lake' : k >= 0.97 ? 'volcano' : k >= 0.93 ? 'dinosaur' : k >= 0.85 ? 'fern' : k >= 0.72 ? 'roundtree' : k >= 0.5 ? 'palm' : 'pinetree';
        if (kind !== 'lake' && kind !== 'volcano' && kind !== 'dinosaur') continue;
        const r = gm._rel((i + pf.hash(i, j, 2)) * pf.CELL, (j + pf.hash(i, j, 3)) * pf.CELL);
        if (r.rz < 1.6 || r.rz > 22 || Math.abs(r.rx) > r.rz * 0.9) continue;
        sc.push({ id: i + ',' + j, kind, rz: +r.rz.toFixed(1), rx: +r.rx.toFixed(1) });
      }
      return { t: gm.t, over: !!gm.over, mode: window.__mode(), found: gm.found.map(w => w.text), gathered: gm.gathered, bumps: gm.bumps, alt: +gm.alt.toFixed(2), head: +gm.head.toFixed(2), bank: +gm.bank.toFixed(2), pitch: +gm.pitch.toFixed(2),
        wing: Object.fromEntries(Object.entries(gm.wing).map(([k, v]) => [k, +v.toFixed(2)])), wonders: gm.wonders.filter(w => !w.got).map(w => ({ text: w.w.text, born: +w.born.toFixed(1) })), treats: gm.treats.filter(q => !q.got).length, puffs: gm.puffs.filter(q => !q.bumped).length,
        say: gm.say && gm.say.text, moment: h && h.moment && h.moment.text || null, goal: h && h.goal, score: gm.score.slice(0, 4), sc };
    });
    if (!S) break;
    await shotFrame();
    gameT = S.t;
    if (S.mode !== 'play' && S.mode !== 'starting') break;
    if (S.t >= secs - 0.01) break;
    const cur = n - 1;
    const evt = (kind, text, still) => { log.events.push({ t: +S.t.toFixed(2), kind, text }); if (still) mark(S.t, still); };
    /* regular stills */
    if (S.t >= nextTick - 1e-6){ nextTick += stillEvery; mark(S.t, 'tick'); }
    /* per second samples */
    if (Math.floor(S.t) !== lastSecSample){ lastSecSample = Math.floor(S.t); log.samples.push({ t: +S.t.toFixed(1), alt: S.alt, head: S.head, bank: S.bank, pitch: S.pitch, wing: S.wing, found: S.found.length, gathered: S.gathered, wonders: S.wonders.length, treats: S.treats, puffs: S.puffs, dinos: S.sc.filter(s => s.kind === 'dinosaur').length, lakes: S.sc.filter(s => s.kind === 'lake').length, volcanoes: S.sc.filter(s => s.kind === 'volcano').length }); }
    /* a wonder appears ahead */
    for (const w of S.wonders){ const key = w.text + '@' + w.born; if (!seenWonder.has(key)){ seenWonder.add(key); evt('wonder-appears', w.text); pending.push({ at: S.t + 0.6, label: 'wonder-appears-' + w.text.replace(/\W+/g, '-') }); } }
    /* found */
    if (S.found.length > seenFind.n){ evt('found', S.found[S.found.length - 1]); pending.push({ at: S.t + 0.35, label: 'find-' + S.found[S.found.length - 1].replace(/\W+/g, '-') }); pending.push({ at: S.t + 1.4, label: 'after-find' }); seenFind.n = S.found.length; }
    /* the moment stamp / the words */
    if (S.moment && !seenText.has(S.moment + '@' + S.found.length)){ seenText.add(S.moment + '@' + S.found.length); evt('moment-stamp', S.moment); pending.push({ at: S.t + 0.5, label: 'moment-stamp' }); }
    if (S.say !== lastSay){ lastSay = S.say; evt('words', S.say); pending.push({ at: S.t + 0.5, label: 'words-' + String(S.say).slice(0, 22).replace(/\W+/g, '-') }); }
    if (S.bumps > lastBumps){ lastBumps = S.bumps; evt('cloud-bump', 'soft cloud'); pending.push({ at: S.t + 0.15, label: 'cloud-bump' }); }
    if (S.gathered > lastGathered){ if (S.gathered === 1 || S.gathered % 5 === 0) pending.push({ at: S.t + 0.1, label: 'gathered-' + S.gathered }); lastGathered = S.gathered; }
    /* scenery sightings */
    for (const s of S.sc){ sceneryEver[s.kind] = sceneryEver[s.kind] || new Set(); if (!sceneryEver[s.kind].has(s.id)){ sceneryEver[s.kind].add(s.id); log.events.push({ t: +S.t.toFixed(2), kind: 'scenery-' + s.kind, text: `${s.kind} at ${s.rz} ahead, ${s.rx} across` });
      if ((s.kind === 'dinosaur' || s.kind === 'volcano') && S.t - lastScenery > 4){ lastScenery = S.t; pending.push({ at: S.t + 0.9, label: 'scenery-' + s.kind }); } } }
    /* the last ten seconds */
    if (!ten && S.t >= secs - 10){ ten = true; mark(S.t, 'last-ten-begin'); }
    if (S.t >= secs - 10 && S.t - tenLast >= 3){ tenLast = S.t; if (S.t > secs - 9.5) mark(S.t, 'last-ten'); }
    for (let i = pending.length - 1; i >= 0; i--) if (S.t >= pending[i].at){ mark(S.t, pending[i].label); pending.splice(i, 1); }
    log.perf.lastT = S.t;
  }
  /* what the sounds were */
  log.sfx = await p.evaluate(() => window.__sfxlog);
  const dm = await p.evaluate(() => ({ draw: window.__drawMs || [], step: window.__stepMs || [] }));
  const stat = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), max: +s[s.length - 1].toFixed(2) }; };
  log.perf.drawMs = stat(dm.draw); log.perf.stepMs = stat(dm.step);
  log.scenery = Object.fromEntries(Object.entries(sceneryEver).map(([k, v]) => [k, v.size]));
  /* Finished! and its hold */
  for (let g = 0; g < 4000; g++){ const t = await p.evaluate(() => (window.__round() || {}).t); const md = await p.evaluate(() => window.__mode()); if (md === 'results' || t == null) break; await pump(2); await shotFrame(); if (g === 0 || g === 15 || g === 40) mark(secs, g === 0 ? 'finished-begins' : 'finished-hold'); if (t >= secs + 4) break; }
  if (stills.length && stills[stills.length - 1].label !== 'finished-hold') mark(secs, 'finished-hold');
  /* the results stage */
  for (let g = 0; g < 4000 && (await p.evaluate(() => window.__mode())) !== 'results'; g++){ await pump(2); await shotFrame(); }
  const tm = await p.evaluate(() => window.__scene().run.times);
  log.results = { times: tm };
  const marks = [[0.5, 'results-blur-rise'], [tm.countStart + 1.6, 'results-counting'], [tm.reveal + 1.9, 'results-reveal'], [tm.buttonsDone + 0.2, 'results-buttons']];
  const end = tm.buttonsDone + 0.8;
  for (let g = 0; g < 4000; g++){
    const s = await p.evaluate(() => { const sc = window.__scene(); return sc && sc.run ? sc.run.t : null; }); if (s == null || s >= end) break;
    await tick(); await shotFrame();
    if (marks.length && s >= marks[0][0]){ mark(secs, marks[0][1]); marks.shift(); }
  }
  log.results.text = await p.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  log.frames = n; log.finalT = gameT;
  await p.close();
  return { frames, stills, log, n };
}

/* ---------------------------------------------------------------- write the outputs: numbered stills, video, sheets */
function emit({ frames, stills, log }, dir, { video, extra = [] }){
  const d = join(OUT, dir); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
  /* drop duplicate (same frame) stills, keeping the more specific label */
  const byFrame = new Map();
  for (const s of stills.sort((a, b) => a.frame - b.frame)){ const o = byFrame.get(s.frame); if (!o || o.label === 'tick') byFrame.set(s.frame, s); }
  const list = [...extra, ...[...byFrame.values()].sort((a, b) => a.frame - b.frame)];
  const w = String(list.length).length < 2 ? 2 : String(list.length).length;
  const names = [];
  list.forEach((s, i) => {
    const tt = s.pre ? 'pre' : 't' + pad(Math.round(s.t), 2);
    const name = `${pad(i + 1, w)}-${tt}${s.label && s.label !== 'tick' ? '-' + s.label : ''}.jpg`.replace(/-+/g, '-').replace(/-\./, '.');
    copyFileSync(s.src || join(frames, pad(s.frame, 5) + '.jpg'), join(d, name)); names.push(name);
  });
  log.stills = names;
  writeFileSync(join(OUT, dir + '-log.json'), JSON.stringify(log, null, 1));
  if (video){
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', join(frames, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '31', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', join(OUT, video)]);
  }
  return names;
}
function sheets(dir, out){
  const d = join(OUT, dir), files = readdirSync(d).filter(f => f.endsWith('.jpg')).sort();
  const per = 36, cols = 6, TW = 320, TH = 180;
  for (let s = 0; s * per < files.length; s++){
    const part = files.slice(s * per, s * per + per), inputs = [], filt = [];
    part.forEach((f, i) => { inputs.push('-i', join(d, f)); filt.push(`[${i}:v]scale=${TW}:${TH},drawbox=x=0:y=0:w=44:h=24:color=black@0.75:t=fill,drawtext=text='${f.slice(0, 2)}':x=5:y=1:fontsize=20:fontcolor=white[v${i}]`); });
    for (let i = part.length; i < per; i++){ inputs.push('-f', 'lavfi', '-i', `color=c=0x202020:s=${TW}x${TH}:d=1`); filt.push(`[${i}:v]null[v${i}]`); }
    const chain = filt.join(';') + ';' + Array.from({ length: per }, (_, i) => `[v${i}]`).join('') + `xstack=inputs=${per}:layout=${Array.from({ length: per }, (_, i) => (i % cols) * TW + '_' + Math.floor(i / cols) * TH).join('|')}[o]`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', chain, '-map', '[o]', '-frames:v', '1', '-q:v', '4', join(OUT, s === 0 ? out + '.jpg' : `${out}-${s + 1}.jpg`)]);
  }
}

/* ---------------------------------------------------------------- the Home tile zoom and cover, in real time (needs the Orlis Server for the family and its Home) */
async function zoomStills(){
  const pathToApp = (f) => pathToFileURL(join(repo, f)).href;
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-pt-server-'));
  const server = await (await import(pathToApp('server/src/app.js'))).start({ dataDir, port: SPORT, discoveryPort: false, host: '127.0.0.1', name: 'Orlis', internetPort: false, starters: [] });
  const api = async (method, path, body, token) => { const r = await fetch(SERVER + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined }); const t = await r.text(); if (!r.ok) throw new Error(path + ' ' + r.status + t.slice(0, 200)); return JSON.parse(t); };
  const signup = await api('POST', '/api/signup', { adult: true, email: 'mum@example.com', password: 'correct-horse-9', name: 'Mum', family: 'The Patels' });
  for (const nm of ['Cubo', 'Mia']) await api('POST', '/api/profiles', { name: nm, avatar: 'cube' }, signup.token);
  const me = await api('GET', '/api/me', null, signup.token), hello = await api('GET', '/api/hello');
  const mia = me.profiles.find(x => x.name === 'Mia');
  const fam = { server: { url: SERVER, id: hello.id, name: hello.name }, token: signup.token, account: me.account, household: me.household, profiles: me.profiles, current: mia.id };
  const out = [];
  const openHome = async () => {
    const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
    await ctx.addInitScript(({ fam, servers }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.lastGame', 'pop-party'); } catch (e) { /* none */ } window.__servers = servers; }, { fam, servers: [{ url: SERVER, name: hello.name, id: hello.id }] });
    await ctx.addInitScript(() => { window.__TAURI__ = { core: { invoke: async (c) => { if (c === 'find_servers') return window.__servers || []; throw new Error('no ' + c); } } }; });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(BASE + '?debug');
    await p.waitForFunction(() => window.__mode && ['who', 'menu'].includes(window.__mode()), null, { timeout: 60000 });
    if (await p.evaluate(() => window.__mode()) === 'who'){ await p.waitForTimeout(1500); await p.evaluate(() => window.__go.toMenu()); }
    await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(3500);
    await p.keyboard.press('Space'); await p.waitForTimeout(1500);
    await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); window.__ptm.bodies({ lineup: '1c', seed: 1 }); setInterval(() => window.__ptm.live(1 / 30), 33); });
    const pos = await p.evaluate(() => { const s = window.__scene(); const it = s.items.findIndex(t => t.item && t.item.g && t.item.g.id === 'ptero-flight'); return it < 0 ? null : { idx: it, row: s.items[it].row, col: s.items[it].col }; });
    console.log('ptero tile at', JSON.stringify(pos));
    await p.evaluate((q) => window.__scene().focusAt({ row: q.row, col: q.col }), pos); await p.waitForTimeout(1500);
    return { ctx, p, pos };
  };
  const shot = async (p, label, wait = 0) => { if (wait) await sleep(wait); const f = join(RAW, `zoom-${out.length}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 80 }); out.push({ src: f, t: 0, pre: true, label }); };
  const pick = (p, pos) => p.evaluate((q) => window.__scene().items[q.idx].el.dispatchEvent(new CustomEvent('pick')), pos);
  { const { ctx, p, pos } = await openHome();
    await shot(p, 'home-tile-focused');
    await pick(p, pos); await sleep(40);
    await p.evaluate(async () => { const { launch } = await import('/src/ui/loading/launch.js'); launch.seek(-0.5); });
    await shot(p, 'tile-zoom-midway', 200);
    await ctx.close(); }
  { const { ctx, p, pos } = await openHome();
    await pick(p, pos);
    await p.waitForFunction(() => document.querySelector('.zc-pic.hold'), null, { timeout: 40000 }).catch(() => console.log('cover never held')); await sleep(700);
    await shot(p, 'cover');
    await p.waitForFunction(() => { const s = window.__start && window.__start(); return s && s.t >= 3.3; }, null, { timeout: 40000 }).catch(() => console.log('how-to never')); await sleep(300);
    await shot(p, 'how-to-play');
    await ctx.close(); }
  await server.close(); rmSync(dataDir, { recursive: true, force: true });
  return out;
}

/* ---------------------------------------------------------------- go */
let zoom = [];
if (want('zoom')) { try { zoom = await zoomStills(); } catch (e) { console.log('zoom failed', e && e.stack || e); } }
if (want('solo')){
  const r = await playRound({ lineup: '1c', tag: 'solo', stillEvery: 3, video: true });
  const names = emit(r, 'solo', { video: 'solo.mp4', extra: zoom });
  sheets('solo', 'sheet-solo');
  console.log('solo stills', names.length, 'frames', r.n, JSON.stringify(r.log.perf));
}
if (want('duo')){
  const r = await playRound({ lineup: '2m', tag: 'duo', stillEvery: 6, video: false });
  const names = emit(r, 'duo', { video: null });
  console.log('duo stills', names.length, 'frames', r.n, JSON.stringify(r.log.perf));
}
console.log('page errors:', errs.length, errs.slice(0, 5).join(' | '));
await b.close(); stopVite(); process.exit(0);
