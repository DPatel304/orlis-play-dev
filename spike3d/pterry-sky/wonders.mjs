/* one still per wonder kind, close up (the real scene, made-up flight): node wonders.mjs */
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (let k = 0; k < 8; k++){
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.goto('file://' + process.cwd() + `/indexart.html?w=640&k=${k}&wz=${process.argv[2] || 14}`); await p.waitForFunction(() => window.mk);
  await p.evaluate(() => { window.mk.set(0.5); window.mk.render(); }); await p.locator('canvas').screenshot({ path: `/tmp/pw${k}.jpg` }); await p.close();
}
await b.close();
