/* The contact sheet of the Spring sandbox's ten Blender things beside their painted 2D pieces (tools/spring-things.html).
     cd app && CHROME=/usr/bin/google-chrome node tools/spring-things-sheet.mjs [--out /tmp/spring-things.jpg] */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './draw-common.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2);
const OUT = resolve(argv[argv.indexOf('--out') + 1] && argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : '/tmp/spring-things.jpg');
const PORT = Number(process.env.PORT || 6432), BASE = `http://127.0.0.1:${PORT}/`, sleep = (ms) => new Promise(r => setTimeout(r, ms));
let vite = null;
try { if (!(await fetch(BASE)).ok) throw 0; } catch {
  vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(BASE)).ok) break; } catch { /* not up */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
}
process.on('exit', () => { if (vite) try { process.kill(-vite.pid); } catch { /* gone */ } });
const b = await launch(process.env.CHROME), p = await b.newPage({ viewport: { width: 2000, height: 980 } });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
await p.goto(BASE + 'tools/spring-things.html');
await p.waitForFunction(() => window.__ready, null, { timeout: 180000 });
await (await p.$('#c')).screenshot({ path: OUT, type: 'jpeg', quality: 88 });
console.log(OUT);
await b.close();
