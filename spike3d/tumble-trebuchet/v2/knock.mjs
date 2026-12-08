import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForFunction(() => window.tt);
await p.evaluate((k) => window.tt.knock(k), process.argv[2]);
for (let i = 0; i < 12; i++){ const r = await p.evaluate(() => { for (let i = 0; i < 30; i++) window.tt.step(1 / 30); return [window.tt.s, window.tt.info()]; }); console.log(r[0].toFixed(1), r[1].fall, r[1].V1, r[1].rocket); }
await b.close();
