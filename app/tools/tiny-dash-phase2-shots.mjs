/* The phase 2 pictures for the owner, 1920 x 1080, written to docs/tiny-dash/phase2/ (one per zone of the 2:00 round: the real game class played by its `auto` player, with the shell's HUD and move card;
   tools/tiny-dash-play.html), and the results screen from the real app with the rig's bodies (tools/playtest-shots.mjs does that: this script runs it at the end).

     cd app && npx vite --port 5191 --strictPort &
     node tools/tiny-dash-phase2-shots.mjs [--out dir] [--players 2] */
import { mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', join(HERE, '../../docs/tiny-dash/phase2')));
mkdirSync(OUT, { recursive: true });
const SHOTS = [['01-start-tumbling-out-of-the-bag', 1.7], ['02-aisle-jump-the-orange', 9.0], ['03-cart-rolls-over-duck', 25.3], ['04-freezer-lean-round-the-ice', 30.4], ['05-ramp-the-camera-climbs', 46.2],
  ['06-shelf-tops-jump-the-gap', 51.6], ['07-shelf-tops-duck-the-sign', 53.8], ['08-car-landing', 69.3], ['09-car-ride-turbo', 76.6], ['10-checkout-belt', 92.2], ['11-checkout-scanner-glow', 106.0], ['12-doors-open', 112]];
const b = await launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.goto(URL + `tools/tiny-dash-play.html?shot=1&players=${opt('players', 2)}&t=0`);
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
for (const [name, t] of SHOTS){
  await p.evaluate((t) => window.__play.draw(t), t); await p.waitForTimeout(150);
  await p.screenshot({ path: join(OUT, name + '.png') }); console.log('wrote', name);
}
await b.close();
void execFileSync;
