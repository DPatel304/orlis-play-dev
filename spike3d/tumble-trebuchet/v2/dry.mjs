import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForFunction(() => window.tt);
const end = +(process.argv[2] || 60); let last = 0; const t0 = Date.now();
while (true){ const r = await p.evaluate(() => { for (let i = 0; i < 15; i++) window.tt.step(1 / 30); return [window.tt.t, window.tt.s, window.tt.info()]; });
  if (r[0] > end) break; if (r[0] - last >= 1){ last = r[0]; console.log(r[0].toFixed(1), r[1].toFixed(1), JSON.stringify(r[2])); } }
console.log('wall', ((Date.now() - t0) / 1000).toFixed(0), 'bodies', await p.evaluate(() => window.tt.bodies()));
await b.close();
