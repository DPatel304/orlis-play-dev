/* The look-off's evidence (src/lookoff/): stills of each style at the same moments, a short video that switches style live, and the draw cost against Pop Party.
     cd app && npx vite --port 5191 --strictPort &          the dev server (DRAW_URL for another address), then
     node tools/lookoff-shots.mjs --shots ../docs/lookoff [--styles A,B] [--quality 80]       1920 x 1080 JPEGs: jump, treat, bridge, in each style
     node tools/lookoff-shots.mjs --video /path/lookoff-ab.webm                              about 25 s, 1280 x 720: A, then B, then A again, switched with the real keys 2 and 1 in the middle of play
     node tools/lookoff-shots.mjs --bench [--scales 1,0.6667] [--out file.json]              draw ms of A and B over a whole round, and of Pop Party in the same run (software canvas: compare, do not read as a frame rate)
   --players N (4 by default for the stills and the bench, 3 for the video). Needs ffmpeg for the video. Playwright is found through PLAYWRIGHT_PATH (see draw-common.mjs). */
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, statSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, prepare, URL as BASE } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const PLAYERS = +opt('players', 0);
const STYLES = String(opt('styles', 'A,B')).split(',');
const page = (style, players, extra = '') => `${BASE.replace(/\/$/, '')}/tools/lookoff-play.html?style=${style}&players=${players}${extra}`;
const b = await launch();

/* the three moments, the same in every style (seconds into the round, played perfectly by the engine's `auto`): a jump (the squash and stretch at the top of the second ball's hop),
   a treat burst (just after the first star of the second line), the bridge (the toy train over the runners) */
const MOMENTS = [['treat', 11.1], ['jump', 13.5], ['bridge', 24.6]];

if (opt('shots')){
  const dir = resolve(opt('shots')); mkdirSync(dir, { recursive: true });
  const q = +opt('quality', 80);
  for (const s of STYLES){
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
    await p.goto(page(s, PLAYERS || 4)); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
    for (const [name, t] of MOMENTS){
      await p.evaluate((t) => window.__lk.seek(t), t);
      await p.evaluate(() => window.__lk.paint());
      await p.screenshot({ path: join(dir, `${s.toLowerCase()}-${name}.jpg`), type: 'jpeg', quality: q });
    }
    await p.close();
  }
  const total = readdirSync(dir).filter(f => f.endsWith('.jpg')).reduce((a, f) => a + statSync(join(dir, f)).size, 0);
  console.log('stills in', dir, (total / 1e6).toFixed(2), 'MB');
}

if (opt('video')){
  const out = resolve(opt('video')); mkdirSync(dirname(out), { recursive: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto(page('A', PLAYERS || 3)); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  await p.evaluate(async () => { await window.__lk.fresh(); window.__lk.warm(); });
  /* both styles are made ready before the first frame (the game does it in the background in the first seconds) */
  await p.evaluate(async () => { await window.__lk.set('B'); window.__lk.warm(); await window.__lk.set('A'); window.__lk.warm(); });
  const dir = mkdtempSync(join(tmpdir(), 'lookoff-vid-')), FPS = 30, SECS = +opt('secs', 25);
  const keys = [[8.5, '2'], [17.0, '1']];                              /* A -> B -> A */
  let n = 0;
  for (let f = 0; f < SECS * FPS; f++){
    const t = f / FPS, k = keys.find(([at]) => Math.abs(at - t) < 0.5 / FPS);
    if (k){ await p.keyboard.press(k[1]); await p.waitForTimeout(30); }
    await p.evaluate(() => { window.__lk.step(1 / 30); window.__lk.paint(); });
    await p.screenshot({ path: join(dir, 'f' + String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 86 });
    if (f % 150 === 0) console.log('frame', f, '/', SECS * FPS, await p.evaluate(() => window.__lk.game().lookoff.id));
  }
  await p.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, 'f%05d.jpg'), '-c:v', 'libvpx-vp9', '-b:v', '1800k', '-maxrate', '2600k', '-bufsize', '4M', '-crf', '32', '-pix_fmt', 'yuv420p', out]);
  rmSync(dir, { recursive: true, force: true });
  console.log('wrote', out, (statSync(out).size / 1e6).toFixed(2), 'MB');
}

if (argv.includes('--bench')){
  const scales = String(opt('scales', '1,0.6667')).split(',').map(Number), res = {};
  /* Pop Party, 20 s into a round with four players (the playtest rig's bodies), timed as tools/draw-bench.mjs times it: step, draw, a 1-pixel read */
  const TIME = ({ scale, frames }) => {
    const W = 1920 * scale, H = 1080 * scale, B = window.__bench, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), dr = [];
    for (let i = 0; i < 20; i++){ B.step(1 / 30, W, H); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); }
    for (let i = 0; i < frames; i++){ B.step(1 / 30, W, H); const m = performance.now(); B.draw(c, W, H); c.getImageData(0, 0, 1, 1); dr.push(performance.now() - m); }
    const q = (a, f) => { a = [...a].sort((x, y) => x - y); return +a[Math.min(a.length - 1, Math.floor(a.length * f))].toFixed(2); };
    return { median: q(dr, 0.5), p90: q(dr, 0.9), mean: +(dr.reduce((x, y) => x + y, 0) / dr.length).toFixed(2) };
  };
  for (const scale of scales){
    res[scale] = {};
    const pp = await prepare(b, 'pop-party');
    res[scale]['pop-party'] = await pp.evaluate(TIME, { scale, frames: 120 });
    await pp.close();
    for (const s of STYLES){
      const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
      await p.goto(page(s, PLAYERS || 4)); await p.waitForFunction(() => window.__ready, null, { timeout: 90000 });
      res[scale]['look-off ' + s] = await p.evaluate((o) => window.__lk.bench(o.s, { scale: o.scale }), { s, scale });
      await p.close();
    }
    const pop = res[scale]['pop-party'];
    console.log(`scale ${scale}: Pop Party draw median ${pop.median} ms (p90 ${pop.p90}, mean ${pop.mean})`);
    for (const s of STYLES){ const r = res[scale]['look-off ' + s]; console.log(`  Look-off ${s}: draw median ${r.draw.median} ms, p90 ${r.draw.p90}, mean ${r.draw.mean}, max ${r.draw.max}; by zone (median) ${Object.entries(r.zones).map(([k, v]) => k + ' ' + v.median).join(', ')}; step median ${r.step.median}`); }
  }
  if (opt('out')) writeFileSync(resolve(opt('out')), JSON.stringify(res, null, 1));
}
await b.close();
