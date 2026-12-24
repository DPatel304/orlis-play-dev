/* The builder part of the Create tour (stills 01-16 and 64-66 of docs/create-review: Home's Create row, the landing, Where, Game, What, Rules, Name, the 3-2-1, Home with three made games, the full landing and Slots full),
   re-taken after the build screens were made TV-sized. The same drive as create-tour-shots.mjs, with the remote's keys.
     cd app && npx vite --port 6465 --strictPort --host 127.0.0.1 &
     node tools/create-builder-shots.mjs [--port 6465] [--out ../docs/create-review/after-builder] [--dpr 1]
   (The original header follows.)
   The real app at 1920 x 1080, pixel ratio 1, a signed-in family faked in the page's storage (there is no Orlis Server: a made game waits on this TV, marked pending).
   The builder is driven with the REMOTE's keys (arrows, OK), the same events the hand gestures give (create/cubo-flow.js): a hand-held pick and "arms up"
   are not scripted, so the ring that fills round a hand and Cubo's gesture demos are not in the pictures. The made game is played by the scripted bodies of
   tools/playtest/rig.mjs through the real tracker (the game's own brain: tools/playtest/made.mjs), as the other tour tools do.
   Writes the numbered stills <out>/NN-name.jpg, tour.jpg (the contact sheet), and tour.json (what each is, and the presses and seconds of the fast path).
   Needs ffmpeg (for the contact sheet). */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const PORT = +opt('port', 6465), DPR = +opt('dpr', 1), OUT = resolve(opt('out', resolve(app, '../docs/create-review/after-builder'))), base = `http://127.0.0.1:${PORT}/`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
for (const f of (existsSync(OUT) ? readdirSync(OUT) : [])) if (f.endsWith(`-dpr${DPR}.jpg`)) rmSync(join(OUT, f));
mkdirSync(OUT, { recursive: true });
let vite = null;
try { if (!(await fetch(base)).ok) throw 0; } catch (e) {
  vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e2) { /* (wait) */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
}
process.on('exit', () => { if (vite) try { process.kill(-vite.pid); } catch (e) { /* gone */ } });
const b = await launch();
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const log = [], facts = { presses: {}, seconds: {}, notes: [] };
let N = 0, ORD = 0;

async function open(seed = null){
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR });
  await ctx.addInitScript(({ fam, seed }) => { try {
    localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1');
    localStorage.setItem('orlis.played', JSON.stringify({ 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 }));
    if (seed) localStorage.setItem('orlis.creations:h', JSON.stringify(seed));
  } catch (e) { /* (no storage) */ } }, { fam: family, seed });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 200)));
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
  return { ctx, p };
}
const shot = async (p, name, label, wait = 350) => {
  await p.waitForTimeout(wait);
  N++; ORD++; const file = `${String(N).padStart(2, '0')}-${name}-dpr${DPR}.jpg`;
  await p.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 86 });
  log.push({ n: N, ord: ORD, name, file, label }); console.log(' ', file, '-', label);
};
const key = (p, k) => p.keyboard.press(k);
const step = (p) => p.evaluate(() => { const c = document.querySelector('.cc'); return c ? c.getAttribute('data-step') : null; });
const waitStep = (p, s, ms = 15000) => p.waitForFunction((s) => { const c = document.querySelector('.cc'); return c && c.getAttribute('data-step') === s; }, s, { timeout: ms });
const st = (p) => p.evaluate(() => { const c = document.querySelector('.cc'); const s = c && c.state; return s ? { step: s.step, q: s.q, group: s.group, tray: s.tray, say: s.say, picks: s.picks && { where: s.picks.where, speed: s.picks.speed, many: s.picks.many }, name: s.names && s.names[s.nameIx] } : null; });

/* bodies (the scripted people) in view, then hooked into the round when it starts */
const BODIES = async (p, lineup) => {
  await p.evaluate(async (lineup) => {
    const rig = await import('/tools/playtest/rig.mjs'), { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } = await import('/src/tracking/pose.js');
    const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
    const T = window.__tour = { rig, pose, world: null, feeder: null, ctx: null, timer: null };
    pose.update = () => {}; rig.resetPose(pose);
    T.world = rig.makeWorld(lineup, 1, {}); T.feeder = new rig.Feeder(pose, lib, { assist: true, cap: 4 });
    pose.on = true; pose.ready = true;
    T.timer = setInterval(() => { if (!T.ctx || !T.ctx.inst){ T.world.step(1 / 30, null, null); T.feeder.step(T.world, 1 / 30); } }, 33);
    for (let i = 0; i < 40; i++){ T.world.step(1 / 30, null, null); T.feeder.step(T.world, 1 / 30); }
  }, lineup);
};

/* the stills are numbered as in the review (01-16, then 64-66) */
const NUM = { 'home-create-row': 1, 'create-landing': 2, 'where-meadow': 3, 'game-kinds': 4, 'what-groups': 5, 'what-parade-food': 6, 'what-first-pick': 7, 'what-tray': 8, 'what-done-focus': 9, 'rules-speed': 10, 'rules-speed-set': 11, 'rules-many': 12, 'rules-many-set': 13, 'name-titles': 14, 'name-second': 15, 'play-countdown': 16, 'home-made-by-us': 64, 'create-landing-full': 65, 'slots-full': 66 };
const shotN = async (p, name, label, wait = 350) => {
  await p.waitForTimeout(wait);
  const n = NUM[name]; if (!n) throw new Error('unnumbered ' + name);
  const file = `${String(n).padStart(2, '0')}-${name}-dpr${DPR}.jpg`;
  await p.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 88 }); console.log(' ', file, '-', label);
};
async function build(){
  const { ctx, p } = await open(null);
  let nav = 0;
  for (; nav < 30; nav++){
    const on = await p.evaluate(() => { const f = document.querySelector('.htile.kfocus, .htile.focus'); return f ? f.className : ''; });
    if (/slot/.test(on)) break;
    await key(p, 'ArrowDown'); await p.waitForTimeout(60);
  }
  await shotN(p, 'home-create-row', 'Home scrolled to the Made by us row: three Make a game slots', 900);
  await key(p, 'Enter');
  await p.waitForFunction(() => window.__mode && window.__mode() === 'create', null, { timeout: 20000 });
  await p.waitForTimeout(2200);
  await shotN(p, 'create-landing', 'Create landing', 200);
  await key(p, 'Enter');
  await waitStep(p, 'where'); await p.waitForTimeout(1300);
  await shotN(p, 'where-meadow', 'Where: a row of worlds', 100);
  await key(p, 'Enter'); await waitStep(p, 'game'); await p.waitForTimeout(1300);
  await shotN(p, 'game-kinds', 'The game kind step', 100);
  await key(p, 'Enter'); await waitStep(p, 'what'); await p.waitForTimeout(1400);
  await shotN(p, 'what-groups', 'What: the five group tiles', 100);
  await key(p, 'Enter'); await p.waitForTimeout(1500);
  await shotN(p, 'what-parade-food', 'What: food parade', 200);
  for (let i = 0; i < 3; i++){
    await key(p, 'Enter'); await p.waitForTimeout(i === 0 ? 900 : 700);
    if (i === 0) await shotN(p, 'what-first-pick', 'What: first pick flying to the tray', 0);
    if (i < 2) await key(p, 'ArrowRight');
    await p.waitForTimeout(600);
  }
  await shotN(p, 'what-tray', 'What: the tray with 3 things', 600);
  await key(p, 'ArrowDown'); await key(p, 'ArrowDown'); await shotN(p, 'what-done-focus', 'What: remote focus on done', 300);
  await key(p, 'Enter'); await waitStep(p, 'rules'); await p.waitForTimeout(1300);
  await shotN(p, 'rules-speed', 'Rules: how fast', 100);
  await key(p, 'ArrowUp'); await p.waitForTimeout(250); await shotN(p, 'rules-speed-set', 'Rules: speed raised one stop', 500);
  await key(p, 'Enter'); await p.waitForTimeout(1200); await shotN(p, 'rules-many', 'Rules: how many', 100);
  await key(p, 'ArrowUp'); await p.waitForTimeout(250); await shotN(p, 'rules-many-set', 'Rules: how many raised one stop', 500);
  await key(p, 'Enter'); await waitStep(p, 'name'); await p.waitForTimeout(1500);
  await shotN(p, 'name-titles', 'Name: the three titles', 100);
  await key(p, 'ArrowRight'); await p.waitForTimeout(900); await shotN(p, 'name-second', 'Name: the second title lit', 100);
  await BODIES(p, '1c');
  await key(p, 'Enter'); await waitStep(p, 'play').catch(() => {});
  await shotN(p, 'play-countdown', 'Play: the 3-2-1', 150);
  await ctx.close();
}
async function full(){
  const mk = (i) => ({ id: 'local-' + i, name: 'Wobbly Apple Bonanza ' + i, makerId: 'p1', pending: true, createdAt: '2026-12-01', updatedAt: '2026-12-01', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' } });
  const { ctx, p } = await open([mk(1), mk(2), mk(3)]);
  for (let i = 0; i < 12; i++){      /* down to the last row, the Made by us row, whose last tile is the Slots full tile */
    const on = await p.evaluate(() => { const f = document.querySelector('.htile.kfocus, .htile.focus, .htile.on'); return f ? f.className : ''; });
    if (/\bmade\b|\bsq\b/.test(on) && await p.evaluate(() => !!document.querySelector('.htile.slot.full')) && await p.evaluate(() => { const l = [...document.querySelectorAll('.hlab')].pop(); const f = document.querySelector('.htile.on'); return !!(l && f && f.closest('.hsec') === l.closest('.hsec')); })) break;
    await key(p, 'ArrowDown'); await p.waitForTimeout(150);
  }
  await shotN(p, 'home-made-by-us', 'Home with 3 made games: the Made by us row, with a Slots full tile', 600);
  await p.evaluate(() => window.__go.toCreate());
  await p.waitForFunction(() => window.__mode && window.__mode() === 'create', null, { timeout: 20000 });
  await p.waitForTimeout(2200);
  await shotN(p, 'create-landing-full', 'Create landing with three games made', 200);
  await key(p, 'Enter'); await shotN(p, 'slots-full', 'Slots full: pressing Make a game', 700);
  await ctx.close();
}
await build(); await full();
await b.close();
process.exit(0);
