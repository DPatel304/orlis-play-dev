/* What the 3D check's scene costs at each quality tier, in draw calls and triangles as three.js counts them (the shadow pass included). DRAW_URL=http://127.0.0.1:5591/ node tools/kit3d-probe.mjs */
import { launch, URL } from './draw-common.mjs';
const b = await launch(process.env.CHROME || '/usr/bin/google-chrome');
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto(URL + 'tools/kit3d.html?view=scene&t=0');
await p.waitForFunction(() => window.__ready, null, { timeout: 100000 });
const r = await p.evaluate(() => {
  const bench = window.__bench, c = document.getElementById('c').getContext('2d'), out = [];
  for (let t = 0; t < 5; t++){ bench.art.setQuality(t, true); bench.frame(c, 1 / 30); bench.frame(c, 1 / 30); const i = bench.info(); out.push({ tier: t, calls: i.calls, triangles: i.triangles }); }
  return out;
});
console.log(JSON.stringify(r));
await b.close();
