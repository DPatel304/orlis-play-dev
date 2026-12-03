/* Times Sky Painter's draw() in headless Chromium (tools/sky-painter-timing.html), for the game in this folder:
     node tools/sky-painter-timing.mjs [--secs 40] [--port 6198] [--covers frost,clouds,snow,foam,sand] [--players 2]
   Prints the mean, median, 95th percentile and worst draw time in ms for each cover. Software drawing: compare two runs of this (before and after a change), not with a real screen. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const PORT = +opt('port', 6198), covers = opt('covers', 'frost,clouds,snow,foam,sand').split(','), secs = opt('secs', '40'), players = opt('players', '2');
const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch(), all = [];
  for (const cover of covers){
    const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
    const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto(`http://127.0.0.1:${PORT}/tools/sky-painter-timing.html?secs=${secs}&players=${players}&cover=${cover}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
    const t = await p.evaluate(() => window.__timing); all.push(t);
    console.log(cover.padEnd(7), JSON.stringify(t), errs.length ? 'ERRORS ' + errs.join('|') : '');
    await p.close();
  }
  const m = (k) => (all.reduce((a, t) => a + t[k], 0) / all.length).toFixed(2);
  console.log('mean of covers: draw mean', m('mean'), 'ms, p95', m('p95'), 'ms, step mean', m('stepMean'), 'ms');
  await b.close();
} finally { vite.kill(); }
