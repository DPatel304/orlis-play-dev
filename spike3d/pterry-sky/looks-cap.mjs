/* stills of the Pterry mock-ups: node looks-cap.mjs outdir [w] */
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
import { mkdirSync } from 'node:fs';
const [out, w = '960'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const d of (process.env.DS || '0,1,2,3').split(',').map(Number)){
  const p = await b.newPage({ viewport: { width: +w, height: Math.round(w * 9 / 16) } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto('file://' + process.cwd() + '/indexlooks.html?w=' + w + '&d=' + d); await p.waitForFunction(() => window.mk, null, { timeout: 120000 });
  await p.evaluate(() => { window.mk.set(40); window.mk.render(); window.mk.render(); });
  await p.locator('canvas').screenshot({ path: `${out}/d${d}-game.jpg`, type: 'jpeg', quality: 92 });
  await p.evaluate(() => { window.mk.hero(true); window.mk.set(40.4); window.mk.render(); window.mk.render(); });
  await p.locator('canvas').screenshot({ path: `${out}/d${d}-hero.jpg`, type: 'jpeg', quality: 92 });
  await p.close();
}
await b.close();
