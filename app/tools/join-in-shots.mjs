/* Hands up to play (decision 0285) in the REAL app: scripted people stand in view, some put their hands up, and the loading screen is photographed. Prints what happened, and exits 1 if the wrong ones play.
     cd app && npx vite --port 5191 --strictPort &   then   node tools/join-in-shots.mjs --out <folder> [--game pop-party] [--up 2] [--lineup 4m+s] [--again] */
import { mkdirSync } from 'node:fs';
import { launch, URL } from './draw-common.mjs';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const OUT = arg('out', '/tmp/join-in'), GAME = arg('game', 'pop-party'), UP = +arg('up', 2), LINEUP = arg('lineup', '4m+s');
mkdirSync(OUT, { recursive: true });
const b = await launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); let bad = 0;
p.on('pageerror', e => { bad++; console.log('pageerror', e.message.slice(0, 300)); });
await p.goto(URL + `?game=${GAME}&join=1&debug`);
await p.waitForFunction(() => window.__go && window.__mode() === 'play', null, { timeout: 60000 });
await p.evaluate(async ({ GAME, LINEUP }) => {
  const rig = await import('/tools/playtest/rig.mjs'), { pose, ...lib } = await import('/src/tracking/pose.js'), { byId } = await import('/src/games/index.js');
  pose.update = pose.standby = pose.sleep = () => {}; pose.wake = async () => {}; rig.resetPose(pose); pose.on = true; pose.mouse.active = false; pose.reason = '';
  const world = rig.makeWorld(LINEUP, 3), feeder = new rig.Feeder(pose, lib, { assist: false }), up = window.__up = new Set(); world.noLapse = true;
  const brain = { act(c, q, now){ for (const [h, s] of [[q.L, q.J.lSh], [q.R, q.J.rSh]]) if (up.has(q.idx)) h.goal(s.x, s.y - q.armLen * q.k * 0.95, now); else h.release(now); } };
  let last = performance.now(); setInterval(() => { const now = performance.now(); for (let n = 0; last < now && n < 30; n++, last += 1000 / 30){ world.step(1 / 30, brain, {}); feeder.step(world, 1 / 30); } }, 30);
  window.__go.toMenu(); window.__go.toGame(byId(GAME));
}, { GAME, LINEUP });
const shot = async (n) => { await p.screenshot({ path: `${OUT}/${GAME}-${n}.jpg`, type: 'jpeg', quality: 88 }); console.log(n, await p.evaluate(() => { const s = window.__start(), j = window.__join(); return JSON.stringify({ t: s && +s.t.toFixed(2), words: j && j.words, here: j && [...j.here], admit: window.__pose.admit && [...window.__pose.admit] }); })); };
const until = (f, a) => p.waitForFunction(f, a, { timeout: 45000 });
async function round(tag){
  await until(() => window.__join() && window.__join().t > 1);
  await p.waitForTimeout(tag ? 1200 : 11000); await shot(tag + '1-hands-up');
  await p.evaluate((n) => { for (let i = 0; i < n; i++) window.__up.add(i); }, UP);
  await until((n) => { const j = window.__join(); return !j || j.here.size >= n; }, UP); await p.waitForTimeout(700); await shot(tag + '2-joined');
  await p.evaluate(() => window.__up.clear());
  await until(() => !window.__start() || window.__start().went); await p.waitForTimeout(1500); await shot(tag + '3-playing');
  const n = await p.evaluate(() => window.__pose.admit.size); if (n !== UP){ bad++; console.log('FAIL', n, 'play, not', UP); }
}
await round('');
if (process.argv.includes('--again')){
  await p.evaluate(() => window.__go.showResults());
  await until(() => window.__scene()?.run?.buttonsOn); await p.waitForTimeout(500);
  await p.getByText('Play again').first().click(); await round('again-');
}
await b.close(); process.exit(bad ? 1 : 0);
