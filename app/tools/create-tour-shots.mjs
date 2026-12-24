/* A picture tour of Cubo's Create in the REAL app (capture only: changes no app code), for a review of Create.
     cd app && npx vite --port 6461 --strictPort --host 127.0.0.1 &
     node tools/create-tour-shots.mjs [--port 6461] [--out ../docs/create-review]
   The real app at 1920 x 1080, pixel ratio 1, a signed-in family faked in the page's storage (there is no Orlis Server: a made game waits on this TV, marked pending).
   The builder is driven with the REMOTE's keys (arrows, OK), the same events the hand gestures give (create/cubo-flow.js): a hand-held pick and "arms up"
   are not scripted, so the ring that fills round a hand and Cubo's gesture demos are not in the pictures. The made game is played by the scripted bodies of
   tools/playtest/rig.mjs through the real tracker (the game's own brain: tools/playtest/made.mjs), as the other tour tools do.
   Writes the numbered stills <out>/NN-name.jpg, tour.jpg (the contact sheet), and tour.json (what each is, and the presses and seconds of the fast path).
   Needs ffmpeg (for the contact sheet). */
import { spawn, execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, rmSync, writeFileSync, readdirSync } from 'node:fs';
import { launch } from './draw-common.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(here, '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : argv[i + 1]; };
const PORT = +opt('port', 6461), OUT = resolve(opt('out', resolve(app, '../docs/create-review'))), base = `http://127.0.0.1:${PORT}/`;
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
const family = { server: { url: 'http://127.0.0.1:8099', id: 's', name: 'Home' }, token: 't', account: { id: 'a', email: 'a@b.c', role: 'owner' }, household: { id: 'h', name: 'Family' }, profiles, current: 'p1' };
const log = [], facts = { presses: {}, seconds: {}, notes: [] };
let N = 0, ORD = 0;

async function open(seed = null){
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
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
  N++; ORD++; const file = `${String(N).padStart(2, '0')}-${name}.jpg`;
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
const HOOK = (p, brainId) => p.evaluate(async (brainId) => {
  const T = window.__tour; await import('/tools/playtest/made.mjs');
  const brain = T.rig.BRAINS[brainId], inst = window.__round();
  T.ctx = { inst, world: T.world, game: window.__game() };
  const orig = inst.step.bind(inst);
  inst.step = (dt, W, H) => { dt = Math.min(dt, 1 / 20); T.pose.mouse.active = false; T.world.step(dt, brain, T.ctx); T.feeder.step(T.world, dt); return orig(dt, W, H); };
}, brainId);
const ff = (p, secs, until = null) => p.evaluate(({ secs }) => { const inst = window.__round(); for (let i = 0; i < Math.round(secs * 30); i++){ inst.step(1 / 30, innerWidth, innerHeight); if (inst.over) break; } return { t: inst.t, over: !!inst.over, score: inst.score && inst.score.slice(0, 2), hp: inst.hp && inst.hp.slice(0, 2), things: inst.things.filter(x => !x.dead).length }; }, { secs });
const mode = (p) => p.evaluate(() => window.__mode());

/* one whole game, from Home: the keys for each step, and a still at each. opts: the kind, the world (Right presses at Where), the group (Right presses), what to take, and whether to take the stills */
async function makeOne(kind, o){
  const { ctx, p } = await open(o.seed || null);
  const P = (n) => (name, label, w) => shot(p, `${name}`, label, w);
  const keysUsed = []; const press = async (k) => { keysUsed.push(k); await key(p, k); };
  const t0 = Date.now();
  /* Home to the Create page: the keys that reach the "Make a game" slot (a pick event is the same as OK) */
  let nav = 0;
  for (; nav < 30 && !(o.seed && o.full); nav++){
    const on = await p.evaluate(() => { const f = document.querySelector('.htile.kfocus, .htile.focus'); return f ? f.className : ''; });
    if (/slot/.test(on)) break;
    const hasSlot = await p.evaluate(() => !!document.querySelector('.htile.slot'));
    await key(p, 'ArrowDown');
    await p.waitForTimeout(60);
    if (!hasSlot) break;
  }
  const slotFocused = await p.evaluate(() => /slot/.test((document.querySelector('.htile.kfocus, .htile.focus') || {}).className || ''));
  facts.notes.push(`${kind}: ${nav} Down presses on Home, slot focused: ${slotFocused}`);
  if (o.home) await shot(p, 'home-create-row', 'Home scrolled to the Create row: three Make a game slots (the focus is on the first)', 900);
  if (o.seed && o.full){ for (let i = 0; i < 4; i++){ await key(p, 'ArrowDown'); await p.waitForTimeout(150); } await shot(p, 'home-made-by-us', 'Home with 3 made games: a Made by us row, no Make a game slot left', 600); await p.evaluate(() => window.__go.toCreate()); }
  else { await key(p, 'Enter'); keysUsed.push('Home: ' + nav + 'xDown + OK'); }
  await p.waitForFunction(() => window.__mode && window.__mode() === 'create', null, { timeout: 20000 });
  await p.waitForTimeout(2200);
  if (o.landing) await shot(p, 'create-landing', 'Create landing: Make a game banner, Cubo, three family slots', 200);
  const tLand = Date.now();
  if (o.seed && o.full){
    await shot(p, 'create-landing-full', 'Create landing with three games made (a Made-by-us row of three)', 200);
    await key(p, 'Enter'); await shot(p, 'slots-full', 'Slots full: pressing Make a game with 3 games made', 700);
    await ctx.close(); return;
  }
  await key(p, 'Enter'); keysUsed.push('OK (start)');
  await waitStep(p, 'where'); await p.waitForTimeout(1300);
  if (o.where) await shot(p, 'where-meadow', 'Where: the world carousel, first world (Meadow), its neighbours peeking', 100);
  for (let i = 0; i < o.worldKeys; i++){ await press('ArrowRight'); await p.waitForTimeout(800); if (o.where && i === 0) await shot(p, 'where-next', 'Where: after one Right (Night)', 100); }
  await press('Enter'); keysUsed.push('OK (world)');
  await waitStep(p, 'game'); await p.waitForTimeout(1300);
  if (o.game) await shot(p, 'game-kinds', 'The game kind step: four cards Collect, Dodge, Keep up, Stack', 100);
  for (let i = 0; i < o.kindKeys; i++) await press('ArrowRight');
  if (o.game && o.kindKeys) await shot(p, `game-kinds-${kind}`, `Kind step, ${kind} focused`, 700);
  await press('Enter');
  await waitStep(p, 'what'); await p.waitForTimeout(1400);
  if (o.what) await shot(p, 'what-groups', 'What: the five group tiles', 100);
  for (let i = 0; i < o.groupKeys; i++) await press('ArrowRight');
  await press('Enter'); keysUsed.push('OK (group)');
  await p.waitForTimeout(1500);
  if (o.what) await shot(p, `what-parade-${o.groupName}`, `What: ${o.groupName} parade`, 200);
  for (let i = 0; i < o.take; i++){
    await press('Enter'); await p.waitForTimeout(i === 0 ? 900 : 700);
    if (o.what && i === 0) await shot(p, 'what-first-pick', 'What: first pick flying to the tray', 0);
    if (i < o.take - 1) await press('ArrowRight');
    await p.waitForTimeout(600);
  }
  if (o.what) await shot(p, 'what-tray', `What: the tray with ${o.take} things picked`, 600);
  await press('ArrowDown'); await press('ArrowDown'); if (o.what) await shot(p, 'what-done-focus', 'What: remote focus on the "done" button', 300);
  await press('Enter'); keysUsed.push('OK (done)');
  await waitStep(p, 'rules'); await p.waitForTimeout(1300);
  if (o.rules){ await shot(p, 'rules-speed', 'Rules: how fast (default stop shown)', 100); }
  for (let i = 0; i < o.speedKeys; i++){ await press('ArrowUp'); await p.waitForTimeout(250); }
  if (o.rules && o.speedKeys) await shot(p, 'rules-speed-set', `Rules: speed raised ${o.speedKeys} stop(s)`, 500);
  await press('Enter'); await p.waitForTimeout(1200);
  if (o.rules) await shot(p, 'rules-many', 'Rules: how many (the background shows the result)', 100);
  for (let i = 0; i < o.manyKeys; i++){ await press('ArrowUp'); await p.waitForTimeout(250); }
  if (o.rules && o.manyKeys) await shot(p, 'rules-many-set', `Rules: how many raised ${o.manyKeys} stop(s)`, 500);
  await press('Enter'); keysUsed.push('OK x2 (rules)');
  await waitStep(p, 'name'); await p.waitForTimeout(1500);
  if (o.name) await shot(p, 'name-titles', 'Name: the three titles', 100);
  if (o.name){ await press('ArrowRight'); await p.waitForTimeout(900); await shot(p, 'name-second', 'Name: the second title lit (Right)', 100); }
  const picked = await st(p);
  facts.notes.push(`${kind}: name kept ${JSON.stringify(picked && picked.name)}, picks ${JSON.stringify(picked && picked.picks)}`);
  await BODIES(p, o.lineup);
  await press('Enter'); keysUsed.push('OK (keep name)');
  await waitStep(p, 'play').catch(() => {});
  if (o.name) await shot(p, 'play-countdown', 'Play: the 3-2-1 with Cubo (saving the game)', 150);
  await p.waitForFunction(() => ['lineup', 'starting', 'play'].includes(window.__mode()), null, { timeout: 40000 });
  const tPlay = Date.now();
  facts.presses[kind] = keysUsed; facts.seconds[kind] = { landingToPlayMode: +((tPlay - tLand) / 1000).toFixed(1), homeToPlayMode: +((tPlay - t0) / 1000).toFixed(1) };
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
  const t = async (name, label, secs) => { const r = await ff(p, secs); await p.waitForTimeout(450); await shot(p, name, label + ` (t=${r.t.toFixed(0)}s, ${JSON.stringify({ score: r.score, hp: r.hp, onScreen: r.things })})`, 0); marks.push(r); };
  await shot(p, `${kind}-go`, `${kind}: the first moment of play`, 200);
  await t(`${kind}-early`, `${kind} early`, 8);
  await t(`${kind}-mid`, `${kind} middle`, 22);
  await t(`${kind}-late`, `${kind} late`, 24);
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

/* the fast path: the fewest presses from Home to GO, with only the waits the steps need (a step must have opened before its key counts); one thing, the defaults, no stills */
async function fastPath(){
  const { ctx, p } = await open();
  for (let i = 0; i < 6; i++) await key(p, 'ArrowDown');
  await p.waitForTimeout(500);
  const marks = {}; let presses = 0; const T0 = Date.now(); const at = (k) => { marks[k] = +((Date.now() - T0) / 1000).toFixed(1); };
  const K = async (k) => { presses++; await key(p, k); };
  await K('Enter'); await p.waitForFunction(() => window.__mode() === 'create', null, { timeout: 20000 }); at('create page open');
  await p.waitForSelector('.chero', { timeout: 10000 }); await p.waitForTimeout(600);
  await K('Enter'); await waitStep(p, 'where'); at('where');
  await K('Enter'); await waitStep(p, 'game'); at('game');
  await K('Enter'); await waitStep(p, 'what'); at('what');
  await K('Enter'); await p.waitForTimeout(400); at('group opened');
  await K('Enter'); await p.waitForTimeout(300); at('one thing taken');
  await K('ArrowDown'); await K('ArrowDown'); await K('Enter'); await waitStep(p, 'rules'); at('rules');
  await K('Enter'); await p.waitForTimeout(300); await K('Enter'); await waitStep(p, 'name'); at('name');
  await BODIES(p, '1c');
  await K('Enter'); await waitStep(p, 'play').catch(() => {}); at('3-2-1 begins');
  await p.waitForFunction(() => ['lineup', 'starting', 'play'].includes(window.__mode()), null, { timeout: 40000 }); at('game screen (How to play)');
  await p.waitForFunction(() => { const s = window.__start && window.__start(); return s && s.went; }, null, { timeout: 60000, polling: 100 }); at('GO');
  facts.fast = { presses: presses + 6 + ' (6 Down on Home + ' + presses + ')', Home_arrows: 6, create_presses: presses, seconds_from_the_OK_on_the_Make_a_game_slot: marks };
  console.log('fast', JSON.stringify(facts.fast));
  await ctx.close();
}
await fastPath();

const BASE = { home: false, landing: false, where: false, game: false, what: false, rules: false, name: false, start: false, results: false, take: 1, worldKeys: 0, kindKeys: 0, groupKeys: 0, groupName: 'food', speedKeys: 0, manyKeys: 0, lineup: '2m' };
/* Collect: the whole tour, with stills of every step */
await makeOne('collect', { ...BASE, home: true, landing: true, where: true, game: true, what: true, rules: true, name: true, start: true, startAll: true, results: true, take: 3, worldKeys: 0, kindKeys: 0, groupKeys: 0, groupName: 'food', speedKeys: 1, manyKeys: 1 });
/* the other three: their own world, group and settings, with stills of the game */
await makeOne('dodge', { ...BASE, start: true, results: true, worldKeys: 1, kindKeys: 1, groupKeys: 1, groupName: 'animals', take: 2, speedKeys: 0, manyKeys: 0, lineup: '4m' });
await makeOne('keepup', { ...BASE, start: true, results: true, worldKeys: 2, kindKeys: 2, groupKeys: 3, groupName: 'toys', take: 1, lineup: '2m' });
await makeOne('stack', { ...BASE, start: true, results: true, worldKeys: 3, kindKeys: 3, groupKeys: 4, groupName: 'nature', take: 2, lineup: '2m' });

/* a built-in game (Pop Party) with the same people, for the look of a built-in start, round and results next to the made games */
async function builtIn(){
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(({ fam }) => { try { localStorage.setItem('orlis.account', JSON.stringify(fam)); localStorage.setItem('orlis.beta', '1'); } catch (e) { /* (no storage) */ } }, { fam: family });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 200)));
  await p.goto(base + '?game=pop-party&fx=0&splash=0');
  await p.waitForFunction(() => window.__pose && window.__go, null, { timeout: 60000 });
  await p.waitForFunction(() => window.__mode && ['play', 'starting', 'lineup'].includes(window.__mode()), null, { timeout: 60000 });
  await p.evaluate(async () => { window.__ptm = await import('/tools/playtest/page.mjs'); });
  const started = p.evaluate(() => window.__ptm.start({ lineup: '2m', seed: 1, id: 'pop-party' }));
  const T0 = await p.evaluate(() => { const s = window.__start && window.__start(); return s ? { ...s.times } : null; }).catch(() => null);
  for (const [nm, at, lab] of [['howto', 3.2, 'How to play'], ['go', 7.1, 'GO!']]){
    await p.waitForFunction((at) => { const s = window.__start && window.__start(); return !s || s.t >= at; }, at, { timeout: 40000, polling: 40 }).catch(() => {});
    await p.evaluate(() => window.__ptm.live && 0);
    N++; ORD++; const f = `${String(N).padStart(2, '0')}-builtin-popparty-${nm}.jpg`; await p.screenshot({ path: join(OUT, f), type: 'jpeg', quality: 86 });
    log.push({ n: N, ord: ORD, name: `builtin-popparty-${nm}`, file: f, label: `built-in Pop Party for comparison: the start, ${lab}` }); console.log(' ', f);
  }
  await started;
  await p.evaluate(() => window.__ptm.ff(26)); await p.waitForTimeout(500); await shot(p, 'builtin-popparty-mid', 'built-in Pop Party for comparison: a moment of play (t=26s)', 0);
  await p.evaluate(() => { window.__ptm.ff(130, (g) => g.over); window.__finish(); });
  await p.waitForFunction(() => window.__mode() === 'results', null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(3500); await shot(p, 'builtin-popparty-results', 'built-in Pop Party for comparison: results', 0);
  await p.waitForTimeout(9000); await shot(p, 'builtin-popparty-results-3', 'built-in Pop Party for comparison: results, thirteen seconds in', 0);
  await ctx.close();
}
await builtIn();
/* slots full */
const mk = (i) => ({ id: 'local-' + i, name: 'Wobbly Apple Bonanza ' + i, makerId: 'p1', pending: true, createdAt: '2026-12-01', updatedAt: '2026-12-01', picks: { things: [{ id: 'apple', job: 'collect' }], where: 'meadow' } });
await makeOne('full', { ...BASE, seed: [mk(1), mk(2), mk(3)], full: true });
console.log('done', N);
/* the stills in flow order, numbered 01.. in the order they were taken (the start stills of each game are put in as they were) */
log.sort((a, b) => a.ord - b.ord);
const newNames = log.map((l, k) => ({ l, to: `${String(k + 1).padStart(2, '0')}-${l.name}.jpg` }));
for (const x of newNames) execFileSync('mv', [join(OUT, x.l.file), join(OUT, 'r-' + x.to)]);
for (const x of newNames){ execFileSync('mv', [join(OUT, 'r-' + x.to), join(OUT, x.to)]); x.l.file = x.to; x.l.n = +x.to.slice(0, 2); }
writeFileSync(join(OUT, 'tour.json'), JSON.stringify({ stills: log, facts }, null, 1));
/* the contact sheet */
const cols = 5, w = 480, hh = 270, rows = Math.ceil(log.length / cols), inputs = [], filt = [];
log.forEach((l, k) => { inputs.push('-i', join(OUT, l.file)); filt.push(`[${k}:v]scale=${w}:${hh},drawbox=x=0:y=${hh - 30}:w=${w}:h=30:color=black@0.7:t=fill,drawtext=text='${String(l.n).padStart(2, '0')} ${l.file.replace(/^\d+-/, '').replace('.jpg', '')}':x=8:y=${hh - 24}:fontsize=17:fontcolor=white[v${k}]`); });
const layout = log.map((_, k) => `${(k % cols) * w}_${Math.floor(k / cols) * hh}`).join('|');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', filt.join(';') + ';' + log.map((_, k) => `[v${k}]`).join('') + `xstack=inputs=${log.length}:layout=${layout}[o]`, '-map', '[o]', '-frames:v', '1', '-q:v', '4', join(OUT, 'tour.jpg')]);
await b.close();
process.exit(0);
