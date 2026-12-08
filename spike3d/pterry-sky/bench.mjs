import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [page, w] of [['index3d.html', 1920], ['index3d.html', 960], ['index2d.html', 1920], ['index2d.html', 960]]){
  const p = await b.newPage({ viewport: { width: w, height: w * 9 / 16 } });
  await p.goto('file://' + process.cwd() + '/' + page + '?w=' + w); await p.waitForFunction(() => window.mk, null, { timeout: 120000 });
  const r = page.includes('3d') ? [await p.evaluate(() => window.mk.ms(8, true)), await p.evaluate(() => window.mk.ms(8, false))] : [await p.evaluate(() => window.mk.ms(8))];
  console.log(page, w, r.map(x => x.toFixed(0)).join(' / '));
  await p.close();
}
await b.close();
