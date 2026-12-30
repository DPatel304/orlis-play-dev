/* The Speed check's 3D step (Settings > Testing > Speed check, owner only): does this PC draw the 3D kit smoothly? It draws the kit's playroom rug scene (src/kit3d/bench.js: four runners, the toys beside the rug,
   balls and treats, played by the Run engine on Tiny Dash's own route: what Tiny Dash in 3D would draw) at the game's full picture size (1920 x 1080) for about 8 seconds, onto a page canvas that is really on the
   screen, one picture per animation frame. It measures the real time between frames (not an estimate), and reports the frames a second and the quality tier the kit's governor settled on (it steps the picture down
   by itself when the PC is slow: smaller shadows, then none, then a smaller picture). With no WebGL it says so plainly and measures nothing.
   Nothing is sent anywhere; no camera is used. The report lines are pure (tested without a browser); the runner needs the running app. */
import { frameStats, gpuName } from '../../toolbox/perfreport.js';
import { color } from '../../games/assets/palette.js';

export const SECS_3D = 8;
const WARM_3D = 1.5;                      /* seconds thrown away at the start (the shaders are compiling) */
export const TIER_WORDS = ['the best picture', 'smaller shadows', 'no shadows', 'no shadows, picture at 75 percent size', 'no shadows, picture at half size'];
const ms1 = (v) => v.toFixed(1);

/* In a word: smooth only if it ran at 50 frames a second or more with no bad hitches AND the picture did not have to be simplified. */
export function verdict3d(r){
  if (!r || !r.ok || !r.stats) return 'no data';
  const s = r.stats, base = s.fps < 30 || s.p95 > 33.4 ? 'slow' : (s.fps < 50 || s.p95 > 25 || s.over100 > 0 ? 'bumpy' : 'smooth');
  if (r.tier > 0 && base === 'smooth') return 'bumpy';
  return base;
}

/* r: { ok, reason, secs, size: [W, H], gpu, stats (frameStats), tier, tiers, calls, triangles, renderMs } */
export function build3dLines(r){
  const lines = ['== 3D check (the playroom with four runners, what Tiny Dash in 3D would draw) =='];
  if (!r) return [...lines, '3D: not run'];
  if (!r.ok) return [...lines, `3D: not measured. ${r.reason || 'No 3D graphics are available in this window.'}`];
  const s = r.stats;
  if (!s || s.n < 60) return [...lines, `3D: not enough frames to report (${s ? s.n : 0}; the window may have been in the background)`];
  const v = verdict3d(r);
  lines.push(`3D: ${s.fps.toFixed(0)} frames a second, ${v}`);
  lines.push(`  picture: ${r.size[0]}x${r.size[1]}, ${r.secs} s of real frames (first ${WARM_3D} s left out), graphics: ${r.gpu || 'unknown'}`);
  lines.push(`  frame time: typical ${ms1(s.typical)} ms, slowest 5% over ${ms1(s.p95)} ms, slowest 1% over ${ms1(s.p99)} ms, worst ${s.worst.toFixed(0)} ms`);
  lines.push(`  stutters: ${s.slow30} frames slower than 30 fps, ${s.slow20} slower than 20 fps, ${s.over100} over 100 ms (of ${s.n})`);
  lines.push(`  quality: ${r.tier === 0 ? 'stayed at the best picture (tier 0)' : `the picture was stepped down to tier ${r.tier} of 0 to ${r.tiers - 1} (${TIER_WORDS[r.tier] || ''}) to keep up`}`);
  lines.push(`  per frame at the end: ${r.calls} draw calls, ${Math.round(r.triangles / 1000)}k triangles, 3D drawing ${ms1(r.renderMs)} ms`);
  return lines;
}

const wait = (ms) => new Promise(r => setTimeout(r, ms));
const frameOf = () => new Promise(r => requestAnimationFrame(r));

/* Run it. opts: { secs, onProgress({ left }), stopped() }. Always resolves with a result (ok: false and a reason when it could not run). */
export async function run3dCheck({ secs = SECS_3D, onProgress = () => {}, stopped = () => false } = {}){
  const W = 1920, H = 1080;
  let bench = null, canvas = null;
  try {
    const [{ webglAvailable, TIERS }, { createBench }, { quietly }] = await Promise.all([import('../../kit3d/gl.js'), import('../../kit3d/bench.js'), import('../../audio/sound.js')]);
    if (typeof document === 'undefined' || !webglAvailable()) return { ok: false, reason: 'This browser has no WebGL, so the 3D kit cannot draw here. Games in 2D are not affected.' };
    canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    canvas.style.cssText = `position:fixed;left:0;top:0;width:100vw;height:100vh;object-fit:contain;background:${color('shade.ink')};z-index:3;pointer-events:none`;
    document.body.appendChild(canvas);
    const c = canvas.getContext('2d');
    bench = quietly(() => createBench({ W, H }));
    const frames = []; let last = 0, tier = 0, info = null;
    const t0 = performance.now();
    for (;;){
      const now = await frameOf(), t = (now - t0) / 1000;
      if (stopped()) return { ok: false, reason: 'Stopped.' };
      if (last){
        const d = now - last;
        quietly(() => bench.frame(c, d / 1000));
        if (t >= WARM_3D && d < 1000) frames.push(d);
        info = bench.info();
      }
      last = now;
      onProgress({ left: Math.max(0, Math.ceil(WARM_3D + secs - t)) });
      if (t >= WARM_3D + secs) break;
    }
    if (!info || !info.gl) return { ok: false, reason: 'The 3D picture could not be made (WebGL was there but would not start).' };
    tier = info.tier;
    return { ok: true, secs, size: [W, H], gpu: gpuName(), stats: frameStats(frames), tier, tiers: TIERS.length, calls: info.calls, triangles: info.triangles, renderMs: info.ms };
  } catch (e){
    return { ok: false, reason: `The 3D check could not run: ${e && e.message ? e.message : e}` };
  } finally {
    try { if (bench) bench.dispose(); } catch (e){ /* gone */ }
    if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    await wait(0);
  }
}
