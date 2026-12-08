import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
import { mkdirSync, rmSync } from 'node:fs';
const OUT = process.argv[2] || '/tmp/ttf', every = +(process.argv[3] || 1), only = process.argv[4] ? process.argv[4].split(',').map(Number) : null;
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 200)); });
await p.goto('file:///home/user/ttspike/v2/index.html'); await p.waitForFunction(() => window.tt);
const end = await p.evaluate(() => window.tt.T.end), dt = 1 / 30; let n = 0, f = 0; const t0 = Date.now();
while (true){
  const t = await p.evaluate((dt) => { window.tt.step(dt); return window.tt.t; }, dt);
  if (t > end) break;
  f++;
  const want = only ? only.some(x => Math.abs(x - t) < dt / 2) : f % every === 0;
  if (want){ await p.evaluate(() => window.tt.render()); await p.locator('canvas').screenshot({ path: `${OUT}/${String(n).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 85 }); n++; }
}
console.log('frames', n, 'secs', ((Date.now() - t0) / 1000).toFixed(0), 'bodies', await p.evaluate(() => window.tt.bodies()));
await b.close();
