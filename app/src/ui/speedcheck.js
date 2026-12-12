/* Speed check (Settings > Testing > Speed check, owner only): each play game for about 20 seconds with the playtest rig's test players (tools/playtest,
   the same scripted bodies that play the rig's rounds) and the camera off; then, if a camera is connected, a second pass with the real tracker looking
   at the camera as well. The point is numbers from the real machine (the owner's laptop, the TV's PC), not from a headless browser.

   Per game it measures the frame times (the time between one step and the next, as the round report does), the game's own step and draw ms, and
   what the tracker costs a frame; the report adds the graphics chip and the screen. It is plain text for the owner to paste to the assistant:
   nothing is sent anywhere, and the camera's picture is never read here (only the tracker's own timings: pose.inferMs and pose.fps).

   This file has the report (pure: tested without a browser) and the runner (needs the running app: window.__go, __round, ...). The screens are
   in speedcheck-screen.js. */
import { frameStats, gpuName } from './perfreport.js';
import { build3dLines, run3dCheck, SECS_3D } from './speedcheck3d.js';

/* (Pop Party 2.5D and 3D sit beside Pop Party, and Tumble Town beside Pterry Flight, so one check on the TV compares 2D, 2.5D and 3D: the owner, 2026-12-11, "I really want to make sure performance doesn't suffer in 3d") */
export const SPEED_GAMES = ['pop-party', 'pop-party-25d', 'pop-party-3d', 'sky-painter', 'sleepy-bear', 'rocket-race', 'leaf-pile', 'stack-it-high', 'keep-it-up', 'ptero-flight', 'tumble-town', 'save-the-harvest', 'cubions-long-way-home'];
export const SECS = 20;           /* each game, each pass */
const WARM = 2;                   /* seconds at the start of a game that are thrown away (the code is still warming up) */

const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const ms1 = (v) => v.toFixed(1);

/* One run (a game, a pass) as numbers: the frame stats, and the average and slowest-5% of step, draw and tracking. */
export function summarise({ frames = [], step = [], draw = [], track = [] } = {}){
  const f = frameStats(frames);
  if (!f || f.n < 60) return null;
  return { ...f, step: { avg: mean(step), p95: pct(step, 0.95) }, draw: { avg: mean(draw), p95: pct(draw, 0.95) }, track: { avg: mean(track), p95: pct(track, 0.95) } };
}
/* In a word: how a game ran. Smooth: at least 50 frames a second and no bad hitches. Slow: under 30, or a slowest 5% worse than 30 fps. */
export function verdict(s){
  if (!s) return 'no data';
  if (s.fps < 30 || s.p95 > 33.4) return 'slow';
  if (s.fps < 50 || s.p95 > 25 || s.over100 > 0) return 'bumpy';
  return 'smooth';
}

/* The plain-text report. runs: [{ id, name, pass: 'off' | 'on', ...the arrays summarise() takes, pose: { fps, inferMs, people, worker } | null, error?: text }] */
export function buildSpeedReport({ build = 'dev', gpu = '', screen = '', hz = 0, secs = SECS, runs = [], camera = null, cameraNote = '', three } = {}){
  const lines = ['Orlis speed check', `build: ${build}`, `graphics: ${gpu || 'unknown'}`, `screen: ${screen || 'unknown'}${hz ? `, display about ${Math.round(hz)} Hz` : ''}`,
    `each game: ${secs} s with the test players (the playtest rig's), first ${WARM} s left out`,
    `camera pass: ${camera ? `done (${camera})` : `not done${cameraNote ? ` (${cameraNote})` : ''}`}`,
    `note: draw ms is the game's own drawing call; the browser may paint later, which only the frame time shows`];
  const sums = runs.map(r => ({ r, s: r.error ? null : summarise(r) }));
  for (const pass of ['off', 'on']){
    const mine = sums.filter(x => x.r.pass === pass);
    if (!mine.length) continue;
    lines.push('', `== camera ${pass} ==`);
    for (const { r, s } of mine){
      lines.push(`${r.name} [${r.id}]: ${s ? `${s.fps.toFixed(0)} frames a second, ${verdict(s)}` : 'no result'}`);
      if (!s){ lines.push(`  ${r.error || 'not enough frames (the game did not run for long enough)'}`); continue; }
      lines.push(`  frame time: typical ${ms1(s.typical)} ms, slowest 5% over ${ms1(s.p95)} ms, slowest 1% over ${ms1(s.p99)} ms, worst ${s.worst.toFixed(0)} ms`);
      lines.push(`  per frame: step ${ms1(s.step.avg)} ms (slowest 5% ${ms1(s.step.p95)}), draw ${ms1(s.draw.avg)} ms (slowest 5% ${ms1(s.draw.p95)}), tracking ${ms1(s.track.avg)} ms (slowest 5% ${ms1(s.track.p95)})`);
      lines.push(`  stutters: ${s.slow30} frames slower than 30 fps, ${s.slow20} slower than 20 fps, ${s.over100} over 100 ms (of ${s.n})`);
      if (pass === 'on' && r.pose) lines.push(`  camera tracking: ${r.pose.fps.toFixed(0)} looks a second, inference ${r.pose.inferMs.toFixed(1)} ms, in ${r.pose.worker ? 'a separate worker' : 'the main thread'}`);
      /* Two cameras (Settings > Testing > Two cameras): the schedule's mode and the model looks a second at each camera, against looking at one */
      if (pass === 'on' && r.pose && r.pose.two) lines.push(`  two cameras: mode ${r.pose.two.mode || '-'}, model looks a second: camera A ${r.pose.two.looksA.toFixed(1)}, camera B ${r.pose.two.looksB.toFixed(1)} (${r.pose.two.cost.toFixed(2)}x the cost of one camera)${r.pose.two.status && r.pose.two.status !== 'ok' ? `, ${r.pose.two.status}${r.pose.two.note ? ': ' + r.pose.two.note : ''}` : ''}`);
    }
  }
  /* the 3D step (speedcheck3d.js): `three` undefined means the step was not part of this check */
  if (three !== undefined) lines.push('', ...build3dLines(three));
  const ok = sums.filter(x => x.s);
  if (ok.length){
    const worst = ok.slice().sort((a, b) => a.s.fps - b.s.fps)[0];
    lines.push('', `slowest: ${worst.r.name}, camera ${worst.r.pass}, ${worst.s.fps.toFixed(0)} frames a second (${verdict(worst.s)})`);
  }
  return lines.join('\n');
}

/* ------------------------------------------------------------------ the runner (needs the running app) */
/* how fast the screen refreshes, from 40 animation frames */
function displayHz(){
  return new Promise((res) => {
    const t = []; let n = 0;
    const f = (now) => { t.push(now); if (++n < 40) requestAnimationFrame(f); else { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); res(d.length ? 1000 / d[d.length >> 1] : 0); } };
    requestAnimationFrame(f);
    setTimeout(() => res(0), 2000);
  });
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));

/* Play the games and measure them. opts: { secs, ids, camera: 'auto' | true | false, onProgress(state), stopped() }. Returns { runs, text, hz, camera, cameraNote }.
   It borrows the tracker (the test players stand in for the camera, as in the playtest rig) and gives it back at the end. */
export async function runSpeedCheck({ secs = SECS, ids = SPEED_GAMES, camera = 'auto', three = true, onProgress = () => {}, stopped = () => false } = {}){
  const [{ byId }, ptm, { pose }] = await Promise.all([import('../games/index.js'), import('../../tools/playtest/page.mjs'), import('../tracking/pose.js')]);
  const cam = camera === 'auto' ? !!(pose.usingCamera && pose.ready && pose.video && pose.video.srcObject) : !!camera;
  const passes = cam ? ['off', 'on'] : ['off'];
  const keep = { update: pose.update, cap: pose.cap, clock: pose.clock, on: pose.on, ready: pose.ready };
  const hz = await displayHz();
  const runs = [];
  let three3d;
  let total = passes.length * ids.length + (three ? 1 : 0), done = 0, cameraNote = cam ? '' : (camera === false ? 'switched off' : 'no camera is connected');
  try {
    for (const pass of passes){
      for (const id of ids){
        if (stopped()) break;
        const g = byId(id);
        const name = g ? g.name : id;
        onProgress({ phase: 'start', id, name, pass, done, total, left: secs });
        pose.update = keep.update;                                   /* (start() takes it over for the pass that has no camera) */
        const run = { id, name, pass, frames: [], step: [], draw: [], track: [], pose: null };
        try { await measure(ptm, pose, run, { secs, pass, stopped, tell: (left) => onProgress({ phase: 'play', id, name, pass, done, total, left }) }); }
        catch (e){ run.error = e && e.message ? e.message : String(e); }
        runs.push(run); done++;
      }
    }
    /* the 3D step: the kit's playroom, at the full picture size, for real */
    if (three && !stopped()){
      onProgress({ phase: '3d', id: 'kit3d', name: '3D playroom', pass: 'off', done, total, left: SECS_3D });
      try { window.__go && window.__go.toMenu(false); } catch (e){ /* (stay where we are) */ }
      await wait(300);
      three3d = await run3dCheck({ secs: SECS_3D, stopped, onProgress: (p) => onProgress({ phase: '3d', id: 'kit3d', name: '3D playroom', pass: 'off', done, total, left: p.left }) });
    }
  } finally {
    ptm.probe(null);
    pose.update = keep.update; pose.cap = keep.cap; pose.clock = keep.clock; pose.on = keep.on; pose.ready = keep.ready;
    try { ptm.nobody(); } catch (e){ /* (nothing to stand down) */ }
    pose.on = keep.on; pose.ready = keep.ready;
    try { window.__go && window.__go.toMenu(false); } catch (e){ /* (stay where we are) */ }
  }
  const text = buildSpeedReport({
    build: typeof __BUILD__ === 'string' ? __BUILD__ : 'dev', gpu: gpuName(), hz, secs, runs, three: three3d, camera: cam ? 'the real tracker looked at the camera' : null, cameraNote,
    screen: `${innerWidth}x${innerHeight} css px, pixel ratio ${(window.devicePixelRatio || 1).toFixed(2)}`
  });
  return { runs, text, hz, camera: cam, cameraNote, secs, three: three3d };
}

/* one game, one pass: start a round with the test players, wait out the warm-up, then collect `secs` seconds of frames */
async function measure(ptm, pose, run, { secs, pass, stopped, tell }){
  if (window.__crew) window.__crew.lined = true;                  /* (no "who is who" line-up between the rounds) */
  /* the last game's round is left first (back to the menu): its step must not run on while the next one is made ready */
  try { window.__go.toMenu(false); } catch (e){ /* (nothing to leave) */ }
  await wait(400);
  await ptm.start({ lineup: '4m', seed: 1, id: run.id, camera: pass === 'on', fresh: true });
  const inst = window.__round();
  const sink = { step: [], at: [] };
  const od = inst.draw.bind(inst), drawn = [];
  inst.draw = (c, W, H) => { const t0 = performance.now(); const r = od(c, W, H); drawn.push(performance.now() - t0); return r; };
  const ou = pose.update, tracked = [];
  pose.update = function(a, b){ const t0 = performance.now(); const r = ou.call(this, a, b); tracked.push(performance.now() - t0); return r; };
  ptm.probe(sink);
  try {
    const t0 = performance.now();
    let warmed = false;
    for (;;){
      const t = (performance.now() - t0) / 1000;
      if (stopped()) throw new Error('stopped');
      if (!warmed && t >= WARM){ warmed = true; sink.step.length = 0; sink.at.length = 0; drawn.length = 0; tracked.length = 0; }
      if (t >= WARM + secs) break;
      if (t > WARM + 4 && !sink.at.length) throw new Error('the game did not start (is the window in the background?)');
      tell(Math.max(0, Math.ceil(WARM + secs - t)));
      await wait(250);
    }
    for (let i = 1; i < sink.at.length; i++){ const d = sink.at[i] - sink.at[i - 1]; if (d < 1000) run.frames.push(d); }
    run.step = sink.step.slice(); run.draw = drawn.slice(); run.track = tracked.slice();
    run.pose = pass === 'on' ? { fps: pose.fps, inferMs: pose.inferMs, people: pose.personCount, worker: !!pose.worker, two: pose.twoCamInfo ? pose.twoCamInfo() : null } : null;
  } finally {
    ptm.probe(null); pose.update = ou; inst.draw = od;
  }
}
