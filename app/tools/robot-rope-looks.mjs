/* The looks for Robot Rope's robots and aliens:
     cd app && node tools/robot-rope-looks.mjs <folder>                the sheets to pick from, as jpegs
     cd app && node tools/robot-rope-looks.mjs --art block-bot=A.0     a picked look as its art slot's picture (src/assets/pictures/<slot>.webp); A.0 is look A in its first colour */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './draw-common.mjs';
const [OUT, ...picks] = process.argv.slice(2), ART = OUT === '--art', PORT = 6463, BASE = `http://127.0.0.1:${PORT}/`; if (!ART) mkdirSync(OUT, { recursive: true });
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-vite.pid); } catch { /* gone */ } });
for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
const b = await launch(), p = await b.newPage(); p.on('pageerror', e => console.log('page error', String(e)));
await p.goto(BASE + 'tools/robot-rope-looks.html'); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const save = async (name, fn, ...args) => writeFileSync(ART ? `src/assets/pictures/${name}.webp` : join(OUT, name + '.jpg'), Buffer.from((await p.evaluate(([f, a]) => window[f](...a), [fn, args])).split(',')[1], 'base64'));
if (ART) for (const [slot, look] of picks.map(s => s.split('='))) await save(slot, '__piece', ...look.split('.'));
else {
await save('robots', '__sheet', 'robots'); await save('aliens', '__sheet', 'aliens');
for (const [r, a] of [['A', 1], ['B', 2], ['C', 3], ['D', 4]]) await save(`in-the-game-${r}${a}`, '__scene', r, a);
}
await b.close(); process.exit(0);
