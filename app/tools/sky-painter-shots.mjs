/* Renders the stills of the real Sky Painter from tools/sky-painter-shots.html to ../docs/sky-painter/game/:
     node tools/sky-painter-shots.mjs [--out ../docs/sky-painter/game] [--quality 88] [--only scrub,finale] [--port 6196]
   1-scrub.jpg (about 0:10, two hands), 3-half.jpg (about half uncovered), 4-reveal.jpg, 5-finale.jpg (the gallery); (2-tough.jpg is from before 0093, when the tough patches went)
   and, with --layers, the three layers of 0093 into ../docs/sky-painter/layers/: k1-layer1.jpg, k2-scrubbing-layer1.jpg, k3-layer2.jpg, k4-layer3.jpg, k5-revealed.jpg
   (node tools/sky-painter-shots.mjs --layers [--cover frost --pic castle]);
   1920 x 1080, each under 500 KB (it lowers the quality until it fits). Starts vite on port 6196 itself and stops it afterwards; the browser is draw-common.mjs's. */
import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const LAYERS = argv.includes('--layers');
const dir = resolve(process.cwd(), opt('out', resolve(app, LAYERS ? '../docs/sky-painter/layers' : '../docs/sky-painter/game'))), q0 = +opt('quality', 88), PORT = +opt('port', 6196), MAX_KB = 500;
const VIEWS = LAYERS ? ['k1', 'k2', 'k3', 'k4', 'k5'] : ['scrub', 'tough', 'half', 'reveal', 'finale'], only = opt('only') ? opt('only').split(',') : LAYERS ? VIEWS : VIEWS.filter(v => v !== 'tough');
const NAMES = { k1: 'k1-layer1', k2: 'k2-scrubbing-layer1', k3: 'k3-layer2', k4: 'k4-layer3', k5: 'k5-revealed' };
const extra = opt('extra', '');

const vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore' });
try {
  for (let i = 0; ; i++){
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch (e){}
    if (i > 60) throw new Error('vite did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  mkdirSync(dir, { recursive: true });
  for (const v of only){
    await p.goto(`http://127.0.0.1:${PORT}/tools/sky-painter-shots.html?view=${v}${extra}`);
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    const out = resolve(dir, LAYERS ? `${NAMES[v]}.jpg` : `${VIEWS.indexOf(v) + 1}-${v}.jpg`);
    let q = q0;
    for (;;){
      await p.locator('#c').screenshot({ path: out, type: 'jpeg', quality: q });
      const kb = Math.round(statSync(out).size / 1024);
      if (kb < MAX_KB || q <= 40){ console.log(out, kb + ' KB (quality ' + q + ')'); break; }
      q -= 6;
    }
  }
  await b.close();
  console.log(errs.length ? 'ERRORS: ' + errs.join(' | ') : 'no page errors');
} finally { vite.kill(); }
