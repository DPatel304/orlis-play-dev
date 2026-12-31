/* The looks for Nova, on her video call in Last Known Position:
     cd app && node tools/nova-looks.mjs <folder> [look ...]      each look's picture, and the game with her in it, as jpegs (no look: today's too)
     cd app && node tools/nova-looks.mjs --art A                  a picked look as the game's picture (src/assets/pictures/nova-portrait.webp) */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './draw-common.mjs';
import { NOVAS } from './nova-looks.js';
const [OUT, ...picks] = process.argv.slice(2), PORT = 6464, BASE = `http://127.0.0.1:${PORT}/`;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch();
/* a look's picture, 600 x 600, as webp */
const paint = async (k) => { const p = await b.newPage(); const url = await p.evaluate(async (svg) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await i.decode(); const cv = document.createElement('canvas'); cv.width = cv.height = 600; cv.getContext('2d').drawImage(i, 0, 0, 600, 600); return cv.toDataURL('image/webp', 0.92); }, NOVAS[k][1]()); await p.close(); return Buffer.from(url.split(',')[1], 'base64'); };
/* the game 45 seconds in, Nova talking, with that picture as hers */
const inGame = async (k, img) => {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => console.log('page error', String(e)));
  if (img) await p.route(/nova-portrait\.webp/, r => r.request().resourceType() === 'script' ? r.continue() : r.fulfill({ contentType: 'image/webp', body: img }));
  await p.goto(BASE + 'tools/lkp-shots.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 20000 }); await p.waitForTimeout(2000);
  await p.evaluate(() => { window.__start(2); window.__to(45); }); await p.waitForTimeout(1500); await p.evaluate(() => window.__to(45.1));
  await (await p.$('canvas')).screenshot({ path: join(OUT, `game-${k}.jpg`), type: 'jpeg', quality: 90 }); await p.close();
};
if (OUT === '--art') writeFileSync('src/assets/pictures/nova-portrait.webp', await paint(picks[0]));
else {
  mkdirSync(OUT, { recursive: true });
  for (const k of picks.length ? picks : ['today', ...Object.keys(NOVAS)]){
    const img = NOVAS[k] && await paint(k); if (img) writeFileSync(join(OUT, `look-${k}.webp`), img);
    await inGame(k, img); console.log(k);
  }
}
await b.close(); process.exit(0);
