/* stills (and optionally a flight video's frames) of a mock-up page: node cap.mjs page.html outdir "t1,t2,..." [w] [video secs] */
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright/index.js');
import { mkdirSync } from 'node:fs';
const [page, out, ts, w = '1920', vid = '0'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: Math.round(w * 9 / 16) } });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => console.log('console', m.text().slice(0, 300)));
await p.goto('file://' + process.cwd() + '/' + page + '?w=' + w); await p.waitForFunction(() => window.mk, null, { timeout: 120000 });
for (const t of ts.split(',').filter(Boolean)){
  await p.evaluate((t) => { window.mk.set(+t); window.mk.render(); }, t);
  await p.locator('canvas').screenshot({ path: `${out}/t${t}.jpg`, type: 'jpeg', quality: 90 });
}
console.log(JSON.stringify(await p.evaluate(() => window.mk.info())));
console.log('ms/frame (software GL, not the TV)', await p.evaluate(() => window.mk.ms(10)));
if (+vid){ mkdirSync(out + '/v', { recursive: true }); for (let i = 0; i < +vid * 30; i++){ await p.evaluate((t) => { window.mk.set(t); window.mk.render(); }, i / 30); await p.locator('canvas').screenshot({ path: `${out}/v/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88 }); } }
await b.close();
