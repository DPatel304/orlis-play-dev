/* Renders the Pop Party soft 3D mock-up (tools/popparty-3d-mock.html, src/lookoff/3d/popparty-soft.js) to 1920x1080 JPEGs in docs/lookoff/, and prints the time of a frame.
     cd app && npx vite --port 5491 --strictPort &            # the dev server, first (DRAW_URL names it: default http://127.0.0.1:5491/ here)
     node tools/popparty-3d-mock.mjs [play] [play-low] [end] [--out dir]       (no view named: all three)
   Headless Chromium draws WebGL in software (SwiftShader): the milliseconds are far worse than a graphics chip's. */
import { mkdirSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.DRAW_URL ||= 'http://127.0.0.1:5491/';
const { launch, URL } = await import('./draw-common.mjs');
const argv = process.argv.slice(2), HERE = dirname(fileURLToPath(import.meta.url));
const oi = argv.indexOf('--out'), OUT = resolve(oi < 0 ? join(HERE, '../../docs/lookoff') : argv[oi + 1]);
const NAMES = { play: 'popparty-d-play.jpg', 'play-low': 'popparty-d-play-low.jpg', end: 'popparty-d-end.jpg' };
const views = argv.filter(a => NAMES[a]); if (!views.length) views.push('play', 'play-low', 'end');
const b = await launch('/usr/bin/google-chrome');
for (const view of views){
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text().slice(0, 300)); });
  await p.goto(URL + 'tools/popparty-3d-mock.html?view=' + view);
  await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const out = join(OUT, NAMES[view]); mkdirSync(dirname(out), { recursive: true });
  await p.screenshot({ path: out, type: 'jpeg', quality: 84 });
  const bench = await p.evaluate(() => window.__pp.bench(4));
  console.log(view, out, statSync(out).size, 'bytes; frame ms (software GL, 1080p, with the HUD copy):', JSON.stringify(bench));
  await p.close();
}
await b.close();
