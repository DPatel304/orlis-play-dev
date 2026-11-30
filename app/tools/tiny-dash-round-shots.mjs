/* The pictures of the playroom round, 1920 x 1080, written to docs/tiny-dash/playroom/round/: one for every zone and every transition of the 3:00 round (the balloon float and both rests included) (the real game class played by its `auto`
   player, with the shell's HUD and Cubo's move card; tools/tiny-dash-play.html), and the results screen from the real app with the rig's bodies (tools/playtest-shots.mjs).

     cd app && npx vite --port 5191 --strictPort &
     node tools/tiny-dash-round-shots.mjs [--out dir] [--players 2] [--no-results] [--seed 1]

   Each picture is played into: the game runs the second before it frame by frame (30 a second), so the confetti, the bursts and the +1s are there as they are in play. */
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, URL } from './draw-common.mjs';

const argv = process.argv.slice(2);
const opt = (n, d = null) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(opt('out', join(HERE, '../../docs/tiny-dash/playroom/round')));
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (/\.(png|jpg)$/.test(f)) rmSync(join(OUT, f));
/* [file, second]: a zone (its middle, with something happening) or a transition (marked ->) */
export const SHOTS = [
  ['01-start-tumbling-out-of-the-crayon-box', 1.6], ['02-rug-race-jump-the-ball', 29.2], ['03-train-bridge-duck', 55.0],
  ['04-rest-1-toy-train-ride-stars', 66.0], ['05-block-city-lean-between-towers', 88.0], ['06-under-the-bed-duck-the-fringe', 107.6],
  ['07-rest-2-balloon-float-lift-off', 133.0], ['08-balloon-float-past-the-books', 139.0], ['09-along-the-shelf-jump-the-gap', 152.6],
  ['10-slide-down-the-blanket', 161.5], ['11-final-dash-sweets', 168.5], ['12-toy-box-finish', 175.5], ['13-city-to-under-the-bed-the-fringe', 103.4]
];
const b = await launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
/* --seed N: Math.random is a seeded generator, so the confetti and bursts are the same in every run (to compare pictures byte for byte across a code change) */
if (opt('seed')) await p.addInitScript((s) => { let a = s >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, +opt('seed'));
p.on('pageerror', e => console.log('pageerror', e.message.slice(0, 200)));
await p.goto(URL + `tools/tiny-dash-play.html?shot=1&players=${opt('players', 2)}&t=0`);
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
for (const [name, t] of SHOTS){
  await p.evaluate((t) => { window.__bench.seek(Math.max(0, t - 1.0)); for (let i = 0; i < 30; i++){ window.__bench.step(1 / 30); window.__bench.draw(); } }, t);
  await p.waitForTimeout(150);
  await p.screenshot({ path: join(OUT, name + '.jpg'), type: 'jpeg', quality: 85 }); console.log('wrote', name);
}
await b.close();
if (!opt('no-results')){
  /* the results screen: the real app, the rig's bodies, a 2 player line-up; the tool names its files <game>-<lineup>-<moment>.png, we keep the end */
  const tmp = join(OUT, '_r'); mkdirSync(tmp, { recursive: true });
  execFileSync('node', [join(HERE, 'playtest-shots.mjs'), tmp, 'tiny-dash', '2m'], { stdio: 'inherit', env: { ...process.env, BASE: URL.replace(/\/$/, '') } });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(tmp, 'tiny-dash-2m-end.png'), '-q:v', '4', join(OUT, '14-results.jpg')]); rmSync(tmp, { recursive: true, force: true });
  console.log('wrote 14-results');
}
