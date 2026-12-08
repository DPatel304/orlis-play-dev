import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('console', m => console.log(m.text()));
await p.goto('file:///home/user/ttspike/index.html'); await p.waitForFunction(() => window.tt);
await p.evaluate(() => { while (window.tt.t < 7.3) window.tt.step(1/30); console.log(window.tt.t, JSON.stringify(window.tt.dbg && window.tt.dbg())); const m = window.tt.cubo.m; console.log(Object.keys(m).join(','), m.armL.parent === m.body.parent, m.armL.visible, JSON.stringify(m.armL.position), JSON.stringify(m.armL.geometry.boundingBox)); window.tt.render(); }); await p.locator('canvas').screenshot({ path: '/tmp/dbg.jpg' });
await b.close();
