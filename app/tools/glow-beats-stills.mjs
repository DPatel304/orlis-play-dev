/* Glow Beats' stills: round-capture.mjs (same page, same rig bodies, same transform check) taking a picture only at the times asked for.
     PORT=6411 node tools/glow-beats-stills.mjs <lineup e.g. 1c|2m|4m> --at 3.1,12,33.4,52 [--out dir] [--size 1280x720] [--dpr 2] [--results]
     PORT=6411 node tools/glow-beats-stills.mjs --cover /tmp/0-cover.jpg
   --results also takes pictures in the results stage. (Original header:)
   A whole round of any live game, captured frame by frame (capture only: changes no app code), to look for pictures drawn inside pictures.
     PORT=6411 node tools/round-capture.mjs <game-id> <lineup e.g. 1m|4m> [--every 0.5] [--out dir] [--size 960x540] [--dpr 2]
   --dpr 1.25|1.5|2 is the pixel ratio of the page (most Windows TVs and laptops: 125-200 %; a drawing bug that only shows there hid for months). With any dpr the run also checks, after every pumped frame,
   that the shell's canvas transform is still the pixel-ratio scale the shell set (canvas pixels / css pixels): a draw that leaves it changed (the Rocket Race picture-in-picture) is counted and the exit code is 2.
   The real app (vite) on a page whose clock is moved by hand; the tools/playtest bodies stand in for the children (the game's own brain).
   One jpeg every `every` seconds of play, a denser run through the start, "Finished!" and the results stage, and one whenever the mode or stage changes. */
import { spawn } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const ID = 'glow-beats', [LINEUP] = argv.filter((a, i) => !a.startsWith('--') && !(argv[i - 1] || "").startsWith("--"));
const COVER = opt('cover', null) && resolve(opt('cover', null));          /* --cover <file.jpg>: just the cover (the home screen's art and title, 1280 x 720) */
const ATS = String(opt('at', '')).split(',').filter(Boolean).map(Number).sort((a, b) => a - b), RESULTS = argv.includes('--results');
const PERFECT = argv.includes('--perfect');      /* --perfect: staged "ideal children": after the rig moves, each child's hand is put on the pad that is due on its beat (for pictures of Perfect and Together!) */
const TOG = argv.includes('--together');          /* --together: a picture 0.5 s after each "Together!" the rig's children earn (the first four) */
const TOGMAX = +opt('togmax', 4);
const TOGFROM = +opt('togfrom', 0);               /* --togfrom <s>: only Together! moments from this second on */
const EVERY = +opt('every', 0.5), OUT = resolve(opt('out', '/tmp/rr-capture/' + ID + '-' + LINEUP));
const [VW, VH] = String(opt('size', '960x540')).split('x').map(Number), VPORT = Number(process.env.PORT || 6411);
const BASE = `http://127.0.0.1:${VPORT}/`, sleep = (ms) => new Promise(r => setTimeout(r, ms));
if (COVER) mkdirSync(dirname(COVER), { recursive: true }); else { rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true }); }
let vite = null;
try { if (!(await fetch(BASE)).ok) throw 0; } catch (e) {
  vite = spawn('npx', ['vite', '--port', String(VPORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch (e2) { /* not up */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
}
process.on('exit', () => { if (vite) try { process.kill(-vite.pid); } catch (e) { /* gone */ } });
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
if (COVER){
  const b0 = await launch(), p0 = await b0.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const errs = [];
  p0.on('pageerror', e => errs.push(String(e))); p0.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p0.goto(BASE + 'tools/glow-beats-cover.html'); await p0.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await p0.locator('#c').screenshot({ path: COVER, type: 'jpeg', quality: 86 }); console.log(COVER, errs.length ? 'ERRORS ' + errs.join(' | ') : 'no page errors');
  await b0.close(); process.exit(errs.length ? 1 : 0);
}
const b = await launch(), p = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +opt('dpr', 1) });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.addInitScript(`(${VIRTUAL})()`);
await p.goto(BASE + `?game=${ID}&splash=0`);
const pump = (n) => p.evaluate((n) => window.__pump(n), n);
for (let i = 0; i < 600 && !(await p.evaluate(() => !!(window.__pose && window.__go))); i++){ await pump(5); await p.waitForTimeout(20); }
for (let i = 0; i < 400 && !(await p.evaluate(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()))); i++){ await pump(5); await p.waitForTimeout(10); }
await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
const started = p.evaluate(({ lineup, id }) => window.__ptm.start({ lineup, seed: 1, id }), { lineup: LINEUP, id: ID });
let done = false; started.then(() => { done = true; });
let n = 0; const log = []; let drift = 0, driftAt = null;
const checkT = async (where) => { const r = await p.evaluate(() => { const s = document.getElementById('stage'), t = s.getContext('2d').getTransform(), k = s.width / innerWidth; return { ok: Math.abs(t.a - k) < 1e-6 && Math.abs(t.d - k) < 1e-6 && !t.b && !t.c && !t.e && !t.f, t: [t.a, t.b, t.c, t.d, t.e, t.f].map(v => +v.toFixed(3)), k: +k.toFixed(3) }; }); if (!r.ok){ drift++; if (!driftAt){ driftAt = where + ' transform ' + r.t + ' expected scale ' + r.k; console.log('TRANSFORM DRIFT', driftAt); } } };
const shot = async (label) => {
  const t = await p.evaluate(() => { const r = window.__round && window.__round(); return r ? +(r.t || 0).toFixed(2) : -1; });
  const name = `${String(n).padStart(4, '0')}-${label}-t${t}.jpg`; await p.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 78 }); log.push(name); n++;
};
for (let i = 0; i < 4000 && !done; i++){
  await pump(2); await p.evaluate(() => { const s = window.__start && window.__start(); if (!s || !s.went) window.__ptm.live(1 / 30); });
  if (i % 20 === 0) await checkT('start frame ' + i);
  await p.waitForTimeout(1);
}
await started;
let togSeen = 0, togDue = null, togShots = 0, nextAt = 0, lastMode = '', lastStage = '', tail = 0, startN = 0;
for (let g = 0; g < 40000; g++){
  await pump(2);
  const S = await p.evaluate((perfect) => {
    const r = window.__round(), md = window.__mode(), sc = window.__scene && window.__scene(), s = window.__start && window.__start();
    if ((!s || !s.went) || md === 'results') window.__ptm.live(1 / 30);
    const gm = window.__round();
    if (gm && gm.clock && gm.clock.player){ gm.clock.player = null; }       /* (the beat clock is the frame clock here: the page's clock is virtual) */
    if (perfect && gm && gm._hands && !gm.__perfect){ gm.__perfect = true; const real = gm._hands.bind(gm); gm._hands = (i) => {
    const bt = gm.bt, off = () => real(i).map(([s, h]) => [s, { x: h.x, y: 0.97 }]), dx = (i - (gm.players - 1) / 2) * 0.012;
    /* the ideal child (the fly-in design: ONE shared set of pads on eight fixed spots, every child's hand counts on every pad): the hold that is due or held, one hand on its head the whole time; every pad of the move that is due, one hand each */
    const holds = gm.pads.filter(q => q.hold && !q.closed && bt >= q.beatT - 0.1 && bt < q.endT).sort((x, y) => x.x - y.x), hold = holds[0];   /* (a double hold: both hands, one on each head) */
    const near = gm.pads.filter(q => !q.hold && !q.closed && q.state !== 'miss' && q.beatT - bt < 0.06 && q.beatT - bt > -0.12);
    if (hold || near.length){
      const b = near.length ? Math.min(...near.map(q => q.beatT)) : 0, grp = near.filter(q => Math.abs(q.beatT - b) < 1e-6).sort((x, y) => x.x - y.x || x.y - y.y), out = [];
      if (holds.length > 1) return holds.slice(0, 2).map((q, k) => [k ? 'R' : 'L', { x: q.x + dx, y: q.y }]);
        if (hold){ const side = hold.x < 0.5 ? 'L' : 'R'; out.push([side, { x: hold.x + dx, y: hold.y }]); if (grp.length) out.push([side === 'L' ? 'R' : 'L', { x: grp[grp.length - 1].x + dx, y: grp[grp.length - 1].y }]); return out; }
      return grp.length > 1 ? [['L', { x: grp[0].x + dx, y: grp[0].y }], ['R', { x: grp[1].x + dx, y: grp[1].y }]] : [['R', { x: grp[0].x + dx, y: grp[0].y }]];
    }
    return off();
    }; }
    return { sc: gm && gm.score ? gm.score.join('/') + ' perf ' + gm.perfects.join('/') : '', tog: gm ? gm.togethers : 0, starting: !!(s && !s.went), t: r ? r.t : -1, md, over: !!(r && r.over), stage: r && r.stage ? String(r.stage.kind || '') + (r.stage.i != null ? r.stage.i : '') : '', secs: gm ? gm.secs : null };
  }, PERFECT);
  await checkT('game frame ' + g + ' t=' + S.t + ' mode ' + S.md);
  /* How to play, Ready / Set / GO!: the round's clock stands still, so a picture every second of the game's own time (30 steps of 1/30) */
  if (S.starting) continue;
  const late = S.md === 'results' || S.over || (S.secs && S.t >= S.secs - 0.5);
  if (S.md !== lastMode || S.stage !== lastStage){ lastMode = S.md; lastStage = S.stage; }
  if (TOG && S.md === 'play'){ if (S.tog > togSeen){ togSeen = S.tog; if (S.t >= TOGFROM) togDue = S.t + 0.45; } if (togDue != null && S.t >= togDue && togShots < TOGMAX){ togDue = null; togShots++; await shot('together'); } if (togShots >= TOGMAX) break; }
  if (ATS.length && S.md === 'play' && S.t >= ATS[0]){ await shot('at'); ATS.shift(); }
  if (!ATS.length && !RESULTS && !TOG) break;
  if (S.md === 'results'){ tail++; if (RESULTS && (tail === 150 || tail === 330)) await shot('results'); if (tail > 340 || !RESULTS) break; }
  if (S.md !== 'play' && S.md !== 'starting' && S.md !== 'results') break;
}
writeFileSync(join(OUT, 'log.json'), JSON.stringify(log, null, 1));
console.log('frames', n, OUT, 'transform drift frames', drift);
await b.close(); process.exit(drift ? 2 : 0);
