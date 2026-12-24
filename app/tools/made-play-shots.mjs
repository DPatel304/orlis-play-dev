/* Stills of each kind of made game, from Create to the results: How to play, the warm-up, the middle, the surprise (about 30 s), the finale (45 s), the end.
     node tools/made-play-shots.mjs [--port 6463] [--out ../docs/create-review/after]
   The real app at 1920 x 1080, a signed-in family faked in the page's storage (there is no Orlis Server: a made game waits on this TV, marked pending).
   Create is driven by its own events (create/cubo-flow.js), the ones a held hand gives. The made game is played by the scripted bodies of
   tools/playtest/rig.mjs through the real tracker (the game's own brain: tools/playtest/made.mjs), as the other tour tools do.
   Writes the numbered stills <out>/NN-name.jpg, tour.jpg (the contact sheet), and tour.json. Needs ffmpeg (for the contact sheet). */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const PORT = +opt('port', 6463), OUT = resolve(opt('out', resolve(app, '../docs/create-review/after'))), base = `http://127.0.0.1:${PORT}/`;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
let vite = null;
try { if (!(await fetch(base)).ok) throw 0; } catch (e) {
  vite = spawn('npx', ['vite', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: app, stdio: 'ignore', detached: true });
  for (let i = 0; ; i++){ try { if ((await fetch(base)).ok) break; } catch (e2) { /* (wait) */ } if (i > 120) throw new Error('vite did not start'); await sleep(500); }
}
process.on('exit', () => { if (vite) try { process.kill(-vite.pid); } catch (e) { /* gone */ } });
const b = await launch();
const profiles = [{ id: 'p1', accountId: 'a', name: 'Mum' }, { id: 'p2', accountId: 'a', name: 'Leo' }];
const family = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family', createOpen: true }, profiles, current: 'p1' };
const log = [], facts = { notes: [] };
let N = 0, ORD = 0;

async function open(){
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((fam) => { try {
    localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.lastGame', 'pop-party'); localStorage.setItem('orlis.beta', '1'); localStorage.setItem('orlis.firstGame:h', 'made');
    localStorage.setItem('orlis.played', JSON.stringify({ 'pop-party': 1000, 'rocket-race': 900, 'keep-it-up': 800, 'leaf-pile': 700 }));
  } catch (e) { /* (no storage) */ } }, family);
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 200)));
  await p.goto(base + '?debug');
  await p.waitForFunction(() => document.querySelector('.screen.home .htile'), null, { timeout: 90000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(2500);
  return { ctx, p };
}
const shot = async (p, name, label, wait = 350) => {
  await p.waitForTimeout(wait);
  N++; ORD++; const file = `${String(N).padStart(2, '0')}-${name}.jpg`;
  await p.screenshot({ path: join(OUT, file), type: 'jpeg', quality: 86 });
  log.push({ n: N, ord: ORD, name, file, label }); console.log(' ', file, '-', label);
};
const key = (p, k) => p.keyboard.press(k);
const step = (p) => p.evaluate(() => { const c = document.querySelector('.cc'); return c ? c.getAttribute('data-step') : null; });
const waitStep = (p, s, ms = 15000) => p.waitForFunction((s) => { const c = document.querySelector('.cc'); return c && c.getAttribute('data-step') === s; }, s, { timeout: ms });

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
const HOOK = (p, brainId) => p.evaluate(async (brainId) => {
  const T = window.__tour; await import('/tools/playtest/made.mjs');
  const brain = T.rig.BRAINS[brainId], inst = window.__round();
  T.ctx = { inst, world: T.world, game: window.__game() };
  const orig = inst.step.bind(inst);
  inst.step = (dt, W, H) => { dt = Math.min(dt, 1 / 20); T.pose.mouse.active = false; T.world.step(dt, brain, T.ctx); T.feeder.step(T.world, dt); return orig(dt, W, H); };
}, brainId);
const ff = (p, secs, until = null) => p.evaluate(({ secs }) => { const inst = window.__round(); for (let i = 0; i < Math.round(secs * 30); i++){ inst.step(1 / 30, innerWidth, innerHeight); if (inst.over) break; } return { t: inst.t, over: !!inst.over, score: inst.score && inst.score.slice(0, 2), hp: inst.hp && inst.hp.slice(0, 2), things: inst.things.filter(x => !x.dead).length }; }, { secs });
const mode = (p) => p.evaluate(() => window.__mode());

/* one whole game, from Home. o: its place, its group and things, who plays, and which stills to take */
async function makeOne(kind, o){
  const { ctx, p } = await open();
  await p.evaluate(() => window.__go.toCreate()); await p.waitForTimeout(1500);
  await key(p, 'Enter'); await waitStep(p, 'make');
  const ev = (e) => p.evaluate((e) => document.querySelector('.cc').event(e), e);
  for (const e of [{ t: 'open', id: 'place' }, { t: 'place', id: o.place }, { t: 'open', id: 'game' }, { t: 'job', id: kind }, { t: 'open', id: 'things' }, { t: 'group', id: o.group }, ...o.things.map(id => ({ t: 'thing', id })), { t: 'done' }]) await ev(e);
  await shot(p, `${kind}-create`, `${kind}: in Create, playing by itself`, 800);
  await ev({ t: 'go' }); await waitStep(p, 'name');
  facts.notes.push(`${kind}: ${JSON.stringify(await p.evaluate(() => document.querySelector('.cc').state.names))}`);
  await BODIES(p, o.lineup);
  await ev({ t: 'title', ix: 0 });
  await waitStep(p, 'play').catch(() => {});
  await p.waitForFunction(() => ['lineup', 'starting', 'play'].includes(window.__mode()), null, { timeout: 40000 });
  /* the start: How to play, Ready, Set, GO. The game's clock stands still until GO. Stills at fixed moments of the start's own clock. */
  const T0 = await p.evaluate(() => { const s = window.__start && window.__start(); return s ? { ...s.times, how: s.how } : null; });
  facts.notes.push(`${kind}: start times ${JSON.stringify(T0)}`);
  const wanted = o.start ? (o.startAll ? [['howto', T0.ready - 0.6], ['ready', T0.ready + 0.4], ['set', T0.set + 0.4], ['go', T0.go + 0.3]] : [['howto', T0.ready - 0.6], ['go', T0.go + 0.3]]) : [];
  const seen = [];
  for (const [nm, at] of wanted){
    await p.waitForFunction((at) => { const s = window.__start && window.__start(); return !s || s.t >= at; }, at, { timeout: 30000, polling: 40 }).catch(() => {});
    N++; ORD++; const f = `${String(N).padStart(2, '0')}-${kind}-start-${nm}.jpg`; await p.screenshot({ path: join(OUT, f), type: 'jpeg', quality: 86 });
    log.push({ n: N, ord: ORD, name: `${kind}-start-${nm}`, file: f, label: `${kind}: the start, ${nm === 'howto' ? 'How to play' : nm === 'go' ? 'GO!' : nm === 'ready' ? 'Ready' : 'Set'}` }); console.log(' ', f);
  }
  for (let i = 0; i < 200; i++){ const w = await p.evaluate(() => { const s = window.__start && window.__start(); return !s || s.went; }); if (w) break; await p.waitForTimeout(100); }
  const roundOk = await p.evaluate(() => !!window.__round());
  if (!roundOk) throw new Error('no round for ' + kind);
  await HOOK(p, 'made-' + kind);
  await p.waitForTimeout(400);
  for (const f of readdirSync(OUT)) if (f.startsWith('tmp-')) rmSync(join(OUT, f));
  const marks = [];
  const t = async (name, label, target) => { const cur = await p.evaluate(() => window.__round().t); const r = await ff(p, Math.max(0, target - 0.5 - cur)); await p.waitForTimeout(450); await shot(p, name, label + ` (t=${r.t.toFixed(0)}s, ${JSON.stringify({ score: r.score, hp: r.hp, onScreen: r.things })})`, 0); marks.push(r); };
  await shot(p, `${kind}-go`, `${kind}: the first moment of play`, 200);
  await t(`${kind}-early`, `${kind} warm-up`, 9);
  await t(`${kind}-mid`, `${kind} middle`, 22);
  await t(`${kind}-surprise`, `${kind} the surprise at about 30 s`, 31.8);
  await t(`${kind}-finale`, `${kind} the finale, Last bit! at 45 s`, 46.2);
  await t(`${kind}-late`, `${kind} late`, 56);
  facts.notes.push(`${kind}: ${JSON.stringify(marks)}`);
  /* the end and the results */
  await p.evaluate(() => { const inst = window.__round(); for (let i = 0; i < 900 && !inst.over; i++) inst.step(1 / 30, innerWidth, innerHeight); window.__finish && window.__finish(); });
  let finishedShot = false;
  for (let i = 0; i < 60; i++){
    const m = await mode(p);
    if (m === 'results') break;
    if (!finishedShot && i > 2){ await shot(p, `${kind}-finishing`, `${kind}: the end of the round`, 0); finishedShot = true; }
    await p.waitForTimeout(300);
  }
  await p.waitForTimeout(o.results ? 3500 : 5000);
  await shot(p, `${kind}-results`, `${kind}: results (after the stage)`, 0);
  if (o.results){ await p.waitForTimeout(3500); await shot(p, `${kind}-results-2`, `${kind}: results, a few seconds later`, 0); await p.waitForTimeout(6000); await shot(p, `${kind}-results-3`, `${kind}: results, ten seconds in (buttons)`, 0); }
  await ctx.close();
}

await makeOne('collect', { start: true, startAll: true, results: true, place: 'meadow', group: 'food', things: ['apple', 'pear', 'banana'], lineup: '2m' });
await makeOne('keepup', { start: true, results: true, place: 'beach', group: 'toys', things: ['beachball'], lineup: '2m' });
await makeOne('stack', { start: true, results: true, place: 'snow', group: 'nature', things: ['mushroom', 'shell'], lineup: '2m' });

await b.close();
process.exit(0);
