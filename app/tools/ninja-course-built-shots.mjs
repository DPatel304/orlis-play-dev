/* The pictures of the built Ninja Course, 1920 x 1080, written to docs/ninja-course/built/: every zone with one player and with four, the ghost and the split sign, the "New best!" moment, the wall,
   the finish and the results stage (the real app with the rig's bodies, tools/playtest-shots.mjs). The real game class played by its `auto` player, with the shell's HUD and Cubo's move card
   (tools/ninja-course-play.html).

     cd app && npx vite --port 5191 --strictPort &
     node tools/ninja-course-built-shots.mjs [--out dir] [--only name,name] [--no-results]
   `--list` prints the pictures. Needs the dev server (or DRAW_URL). */
import { mkdirSync, rmSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', join(HERE, '../../docs/ninja-course/built')));
/* [file, players, when (a test of the game g: the first moment it is true), extra query]. `ghost=1`: a faster ghost, the player a little behind; `best=1`: a slow ghost, so a new best */
export const SHOTS = [
  ['p1-01-start-stairs', 1, 'g.R[0].x >= 6.2', ''], ['p1-02-logs-jump', 1, 'g.R[0].hop && g.R[0].x > 18.6', '&ghost=1'], ['p1-03-first-split-flag', 1, 'g.R[0].x >= 32.4', '&ghost=1'],
  ['p1-04-rope-bar-duck', 1, 'g.R[0].crouch > 0.8 && g.R[0].x > 37.7', '&ghost=1'], ['p1-05-balance-beam', 1, 'g.R[0].x >= 43.6', '&ghost=1'],
  ['p1-06-vine-swing', 1, 'g.R[0].phase === \'swing\' && g.R[0].swing.u > 0.45', '&ghost=1'], ['p1-07-sprinkler-arc-jump', 1, 'g.R[0].hop && g.R[0].x > 67.6', '&ghost=1'],
  ['p1-08-sprinkler-spray-duck', 1, 'g.R[0].crouch > 0.8 && g.R[0].x > 69.7', '&ghost=1'], ['p1-09-wall-climb', 1, 'g.R[0].wall.rows >= 1.4', '&ghost=1'],
  ['p1-10-wall-top-owl-cheers', 1, 'g.R[0].wall.top > 0.45', '&ghost=1'], ['p1-11-slide-down', 1, 'g.R[0].phase === \'slide\' && g.R[0].wall.slide > 0.95', '&ghost=1'],
  ['p1-12-pile-jump', 1, 'g.R[0].hop && g.R[0].hop.pool && g.t - g.R[0].hop.t0 > 0.38', '&ghost=1'], ['p1-13-finish-time-flag', 1, 'g.R[0].finishT != null && g.t - g.R[0].finishT > 0.9', '&ghost=1'],
  ['p1-15-stumble-comic', 1, 'g.R[0].stumbleT > 0 && g.t - g.R[0].stumbleT > 0.55', '&miss=1&ghost=1'], ['p1-16-beam-wobble-arms-down', 1, 'g.R[0].x >= 43.2', '&miss=1'],
  ['p1-17-vine-wait-reach', 1, 'g.R[0].phase === \'swingWait\' && g.t - g.R[0].swing.arrive > 0.5', '&miss=1'],
  ['p1-14-new-best-moment', 1, 'g.R[0].finishT != null && g.t - g.R[0].finishT > 0.7', '&best=1&moment=1'],
  ['p4-01-start', 4, 'g.t >= 0.5', ''], ['p4-02-logs-jump', 4, 'g.R[0].hop && g.R[0].x > 24.6', ''], ['p4-03-rope-bar-duck', 4, 'g.R[0].crouch > 0.8 && g.R[0].x > 37.7', ''],
  ['p4-04-balance-beam', 4, 'g.R[0].x >= 45', ''], ['p4-05-vine', 4, 'g.R[0].phase === \'swing\' && g.R[0].swing.u > 0.5', ''],
  ['p4-06-sprinkler-spray-duck', 4, 'g.R[0].crouch > 0.8 && g.R[0].x > 69.7', ''], ['p4-07-wall', 4, 'g.R[0].wall.rows >= 1.4', ''], ['p4-08-pile-finish', 4, 'g.R[0].finishT != null && g.t - g.R[0].finishT > 0.9', ''],
  ['p2-01-rope', 2, 'g.R[0].crouch > 0.8 && g.R[0].x > 50.7', ''], ['p2-02-wall', 2, 'g.R[0].wall.rows >= 1.4', '']
];
if (opt('list')){ for (const s of SHOTS) console.log(s[0]); process.exit(0); }
mkdirSync(OUT, { recursive: true });
const only = String(opt('only', '')).split(',').filter(Boolean);
const b = await launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 300)));
p.on('console', m => { if (m.type() === 'error') console.log('console.error', m.text().slice(0, 300)); });
for (const [name, players, t, extra] of SHOTS){
  if (only.length && !only.includes(name)) continue;
  await p.goto(URL + `tools/ninja-course-play.html?shot=1&players=${players}&t=0${extra}`);
  await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
  await p.evaluate((test) => { window.__play.until(new Function('g', 'return ' + test)); window.__play.draw(); }, t);
  await p.waitForTimeout(120);
  await p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 86 }); console.log('wrote', name);
}
await b.close();
