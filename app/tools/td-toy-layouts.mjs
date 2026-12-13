/* node tools/td-toy-layouts.mjs OUTDIR [--art] [toy ...]: writes <toy>.png, each of Tiny Dash's playroom toys as the code draws it, alone on white
   (1024 square), the starting pictures for the art PC's image-to-image batch. --art draws them with the painted pictures on instead (for the after).
   Starts vite on port 5793 itself. Playwright is found through PLAYWRIGHT_PATH or /opt/node-tools/node_modules/playwright. */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeFileSync, mkdirSync } from 'node:fs';
const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..'), PORT = 5793;
const argv = process.argv.slice(2), art = argv.includes('--art'), rest = argv.filter(a => a !== '--art'), out = resolve(rest[0] || 'td-toys');
const TOYS = rest.length > 1 ? rest.slice(1) : ['teddy', 'rings', 'dollhouse', 'toybox', 'blocks', 'train', 'engineback', 'crayonbox', 'piggy', 'globe', 'clock'];
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright');
mkdirSync(out, { recursive: true });
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch {} if (i > 60) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  const b = await chromium.launch({ args: ['--no-sandbox'] }), p = await b.newPage();
  p.on('pageerror', e => console.error(String(e)));
  await p.goto(`http://127.0.0.1:${PORT}/tools/td-toy-layouts.html?art=${art ? 'ai' : 'code'}`);
  await p.waitForFunction(() => window.__ready); await p.waitForTimeout(art ? 3000 : 300);
  for (const t of TOYS){
    const url = await p.evaluate(([n, a]) => window.__render(n, 1024, a ? null : '#ffffff'), [t, art]);
    if (!url){ console.error('no sprite for', t); continue; }
    writeFileSync(resolve(out, t + '.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(t);
  }
  await b.close();
} finally { vite.kill(); }
