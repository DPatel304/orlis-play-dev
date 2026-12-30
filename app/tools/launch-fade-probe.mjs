/* A probe, not a test: does the launch veil really cross-fade (opacity falling over its 0.65 s) when released, and how does the scene move? Prints the veil's computed opacity every 80 ms after release().
     node tools/launch-fade-probe.mjs */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch as browser } from './draw-common.mjs';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..'), PORT = 6195, base = `http://127.0.0.1:${PORT}/`;
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
try {
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e){} if (i > 60) throw new Error('vite did not start'); await new Promise(r => setTimeout(r, 500)); }
  const b = await browser(); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  await p.goto(base + '?debug'); await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  const out = await p.evaluate(async () => {
    const { launch } = await import('/src/ui/loading/launch.js');
    launch.begin({ name: 'Test', blurb: 'x' });
    await new Promise(r => setTimeout(r, 3300));
    const el = document.querySelector('.launchveil'); const rows = [];
    launch.release();
    const t0 = performance.now();
    while (performance.now() - t0 < 1000){ rows.push([Math.round(performance.now() - t0), (+getComputedStyle(el).opacity).toFixed(2), getComputedStyle(el.querySelector('.lscene')).transform.slice(0, 24)]); await new Promise(r => setTimeout(r, 80)); }
    return rows;
  });
  for (const r of out) console.log(r.join('  '));
  await b.close();
} finally { try { process.kill(-vite.pid); } catch (e){ vite.kill(); } }
