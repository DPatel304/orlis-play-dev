/* The standard start of every round (decision 0091): How to play, Ready... Set... GO!, the game's clock and song on GO, play again, Rocket Race's own countdown,
   late joiners wait. The shell's choices are pure here (round-start.js); main.js's wiring is read from its source, as the other shell tests do.
   How to play itself is the window on the game (0230): test/game-window.test.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { StartRun, START, timesFor, howOf, linesOf, lineAt, stepAt, Opening, armsBigger, ARM_GAIN, drawStartOver, drawCountBack, drawStartWorld } from '../src/games/round-start.js';
import popParty from '../src/games/pop-party/game.js';
import cuboKart from '../src/games/turbo-cubo/game.js';
import { GAMES } from '../src/games/index.js';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { pose, L, sizeOf, seated, CLOSE, STAY_CLOSE, WATCH_AFTER, headOf } from '../src/tracking/pose.js';
import * as rig from '../tools/playtest/rig.mjs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const sound = readFileSync(new URL('../src/audio/sound.js', import.meta.url), 'utf8');
const W = 1920, H = 1080, DT = 1 / 60;
const recorder = () => { const log = []; return { log, whoosh: () => log.push('whoosh'), ready: (n) => log.push('beep' + n), set: (n) => log.push('beep' + n), go: (n) => log.push('beep' + n), horn: () => log.push('horn') }; };
/* a canvas that remembers the words drawn on it */
const words = () => { const t = []; const c = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'fillText' || k === 'strokeText' ? (s) => { t.push(String(s)); } : () => {}, set: () => true }); return { c, t }; };

test('the timeline: the window on the game about 5 s and its zoom, then Ready, Set, GO! a gap apart; play again is Ready, Set, GO! over the blurred world (about 2.5 s)', () => {
  const f = timesFor({ how: true });
  assert.ok(f.still >= 5 && f.still <= 6, 'the game plays itself for about 5 s'); assert.ok(f.zoom > f.still && f.ready - f.zoom >= START.winZoom && f.ready < 7.5, 'then the window grows, and has landed before Ready');
  assert.ok(Math.abs(f.set - f.ready - START.gap) < 1e-9 && Math.abs(f.go - f.set - START.gap) < 1e-9);
  assert.ok(f.go - f.ready < 1.6, 'Ready, Set and GO! take about 2.2 s with GO!\'s own hold after');
  const a = timesFor({ how: false });
  assert.ok(a.go < 2.2 && a.ready < 0.5, 'play again: no How to play');
  assert.ok(a.done > a.go && a.done - 0 < 3.1, 'about 2.5 s with the lettering');
});

test('the sounds: three rising beeps and the horn, each once, in order, and a whoosh as the window grows', () => {
  const s = recorder(), run = new StartRun({ how: true, sound: s });
  let wentAt = null;
  for (let i = 0; i < 60 * 9; i++){ if (run.step(DT)) wentAt = run.t; }
  assert.deepEqual(s.log, ['whoosh', 'beep1', 'beep2', 'beep3', 'horn']);
  assert.ok(Math.abs(wentAt - run.times.go) < DT * 1.5, 'step() says so on the frame GO happens, once');
  /* no whoosh without How to play (no window) */
  const s2 = recorder(), r2 = new StartRun({ how: false, sound: s2 }); for (let i = 0; i < 60 * 4; i++) r2.step(DT);
  assert.deepEqual(s2.log, ['beep1', 'beep2', 'beep3', 'horn']);
});

test('the beeps and the horn are in the sound file, as loud as the doubled tick and the Finished! horn', () => {
  assert.match(sound, /readyBeep\(n = 1\)/); assert.match(sound, /goHorn\(\)/);
  const horn = sound.slice(sound.indexOf('goHorn()'), sound.indexOf('"Finished!" (0087)'));
  const fin = sound.slice(sound.indexOf('finished(){'), sound.indexOf('the results stage (0088)'));
  assert.match(horn, /exponentialRampToValueAtTime\(0\.4,/); assert.match(fin, /exponentialRampToValueAtTime\(0\.4,/, 'the same level as Finished!');
  const beep = sound.slice(sound.indexOf('readyBeep(n = 1)'), sound.indexOf('goHorn()'));
  assert.match(beep, /660, 784, 1047/, 'rising');
});

test('the game\'s clock does not advance before GO, and nobody can score: the shell only steps the game once GO has happened', () => {
  pose.mouse.active = false; pose.players.forEach((p, i) => { p.present = i < 3; });
  const inst = popParty.create(3);
  const run = new StartRun({ how: true, sound: recorder() });
  let steps = 0, t0 = null;
  /* this is the shell's loop (main.js), frame by frame: the start's clock runs; the game is stepped only when GO has happened */
  for (let i = 0; i < 60 * 14; i++){
    run.step(DT);
    if (run.t < run.times.go){ inst.startStep && inst.startStep(DT, W, H); assert.equal(inst.t, 0, 'the game\'s clock `t` stays at 0'); assert.ok(inst.score.every(v => !v), 'no scores'); continue; }
    if (t0 == null) t0 = run.t;
    inst.step(DT, W, H); steps++;
  }
  assert.ok(steps > 60 * 4 && inst.t > 4, 'from GO the clock runs');
  /* and in main.js the game is only stepped in the branch where the start is over: How to play, Ready and Set only keep its world drifting */
  const loop = main.slice(main.indexOf('if (start && !start.done){ if (start.step(dt)) beginPlay(); }'), main.indexOf('if (mode === \'outro\' && inst && inst.outro'));
  assert.ok(loop.indexOf('if (start && !start.went)') > 0 && loop.indexOf('if (start && !start.went)') < loop.indexOf('inst.step(dt, W, H)'), 'the game\'s step comes after the branch that holds it');
  assert.match(loop, /start\.hw = howOf\(inst\);[\s\S]{0,600}?try \{ inst\.startStep && inst\.startStep\(dt, W, H\)/);
  assert.ok(!/roundLeft -= dt/.test(loop.slice(0, loop.indexOf('if (start && !start.went)'))), 'the round clock cannot run before it');
});

test('pausing the start: the run is only stepped while the game is not paused, lost or waiting on a phone, and the pause by gesture and "Still there?" wait for GO', () => {
  const play = main.slice(main.indexOf("if (mode === 'play' && inst && !paused && !lost && !padWait){"));
  assert.ok(play.indexOf('start.step(dt)') > 0 && play.indexOf('start.step(dt)') < play.indexOf('inst.step(dt, W, H)'));
  assert.match(main, /if \(mode !== 'play' \|\| paused \|\| \(start && !start\.went\) \|\| backIn \|\| !game\.pauseHold/);
  assert.match(main, /if \(!game\.idleAfter \|\| paused \|\| padWait \|\| \(start && !start\.went\)/);
  /* the remote's Back still pauses in a round (the start is a round) */
  assert.match(main, /if \(mode === 'play' && !lost\)\{ if \(paused\)/);
});

test('the song and the music start on GO, not when the card or the round is made', () => {
  const begin = main.slice(main.indexOf('function beginPlay(){'), main.indexOf('const startEnv = '));
  assert.match(begin, /music\.start\(game\.music\)/); assert.match(begin, /songPlayer\.start\(game\.id, game\.theme\)/);
  const startRound = main.slice(main.indexOf('function startRound(){'), main.indexOf('function beginPlay(){'));
  assert.ok(!/songPlayer\.start\(/.test(startRound) && !/music\.start\(/.test(startRound), 'not in startRound');
  const toGame = main.slice(main.indexOf('function toGame(g){'), main.indexOf('/* Who\'s who, once a session'));
  assert.ok(!/music\.start\(/.test(toGame), 'not when the game is picked');
  /* GO is the only caller */
  assert.equal([...main.matchAll(/beginPlay\(\)/g)].length, 3, 'defined, called on the GO frame, and called at once for a game with no wait');
});

test('play again skips How to play: Ready, Set, GO! over the blurred world; the buttons that mean it say so', () => {
  assert.match(main, /playAgain = againNext; againNext = false/);
  assert.match(main, /new StartRun\(\{ how: !playAgain && !viaPicker,/);   /* (and after the song picker, 0193: How to play came before it) */
  assert.match(main, /function again\(\)\{[^\n]*againNext = true; toGame\(game\); \}/);
  assert.ok(main.includes('onAgain: again,') && main.includes('results(game, again,'), 'the results stage\'s Play again and the plain results card\'s');
  const again = new StartRun({ how: false, sound: recorder() });
  const { c, t } = words(); again.step(1.0);
  drawStartOver(c, W, H, again);
  assert.ok(t.some(s => s.startsWith('Ready')), 'Ready... is up at 1 s');
});

test('Cubo Kart: its own countdown is its GO (no Ready, Set, GO!), so there is no second one', () => {
  assert.equal(cuboKart.ownStart, true);
  const f = timesFor({ how: true, own: true });
  assert.equal(f.ready, f.go); assert.equal(f.set, f.go);
  const s = recorder(), run = new StartRun({ how: true, own: true, sound: s });
  for (let i = 0; i < 60 * 8; i++) run.step(DT);
  assert.deepEqual(s.log, ['whoosh'], 'no Ready, Set, GO! beeps and no horn: Cubo\'s countdown is the GO');
  const { c, t } = words(); drawStartOver(c, W, H, run);
  assert.ok(!t.some(s => /Ready|Set|GO/.test(s)), 'no lettering');
  /* with no How to play (play again) there is nothing to wait for at all: the countdown starts at once */
  const again = new StartRun({ how: false, own: true, sound: recorder() }); again.step(0.0001);
  assert.ok(again.went, 'GO at once'); assert.equal(again.veil, 0, 'and no blur to clear');
  assert.match(main, /own: !!game\.ownStart/);
  assert.match(main, /if \(start\.went\) beginPlay\(\)/);
});

test('How to play shows each game\'s first move and words: the game\'s howTo(), else its card() and hud() words at the start', () => {
  assert.deepEqual({ move: 'reach', text: 'Pop the balloons!' }, (({ move, text }) => ({ move, text }))(howOf(popParty.create(1))));
  /* a game with no howTo(): the card and words it starts with */
  const plain = { card: () => 'reach', hud: () => ({ words: { text: 'Catch the stars!', icon: 'glowstar' } }) };
  assert.deepEqual(howOf(plain), { move: 'reach', text: 'Catch the stars!', icon: 'glowstar' });
  /* no card, no words: nothing to show (the name is still there) */
  assert.deepEqual(howOf({ card: () => null, hud: () => ({}) }), { move: null, text: null, icon: '' });
  assert.deepEqual(howOf({ card: () => 'not-a-move', hud: () => ({ words: { text: '  ' } }) }), { move: null, text: null, icon: '' });
  /* a throwing game is no reason to stop */
  assert.equal(howOf({ card(){ throw new Error('x'); }, hud(){ throw new Error('y'); } }).move, null);
  /* every game in the catalogue can be asked */
  pose.players.forEach((p, i) => { p.present = i < 2; });
  for (const g of GAMES){ if (g.passive) continue; const h = howOf(g.create(2)); assert.ok(h && 'move' in h && 'text' in h, g.id); }
});

test('the hint is not drawn again over the opening of play, but the first move card is (0109); later words still come', () => {
  const o2 = new Opening({ move: 'reach', text: 'Pop the balloons!' });
  const spec = { score: [], words: { text: 'Pop the balloons!', t: 0 } };
  assert.equal(o2.words(spec).words, null, 'the same words: gone');
  const next = { score: [], words: { text: 'Giant balloon!', t: 0 } };
  assert.equal(o2.words(next).words.text, 'Giant balloon!', 'new words arrive');
  assert.equal(o2.words(spec).words.text, 'Pop the balloons!', 'and once released the old words are words like any');
  /* 0233: the move the window showed gets no card until the game has asked for something else */
  const o3 = new Opening({ move: 'reach', text: null }, true);
  assert.deepEqual(['reach', 'reach', 'jump', 'reach', null].map(m => o3.card(m)), [null, null, 'jump', 'reach', null]);
  const late = new Opening({ move: 'reach', text: null }, true); assert.equal(late.card(null), null); assert.equal(late.card('reach'), 'reach', 'a move first asked for later in the round has its card');
  assert.equal(new Opening({ move: 'reach', text: null }).card('reach'), 'reach', 'no preview (a cover in the window): the card shows');
  const none = new Opening({ move: null, text: null }); assert.equal(none.words(spec), spec);
  assert.match(main, /opening \? opening\.card\(want\) : want/);
  assert.match(main, /spec = opening\.words\(spec\)/);
  assert.match(main, /opening = new Opening\(start \? start\.hw : null, previewed\)/);
});

test('the move card is not drawn, nor the HUD, before GO; the lettering is over everything', () => {
  assert.match(main, /if \(start && !start\.went\) return;\s*\/\* \(before GO the start screen is all there is/);
  assert.match(main, /&& \(!start \|\| start\.done\)\) drawMoveCard/);
  assert.ok(main.indexOf('drawHUD(dt);\n  if (starting && start && !paused && !backIn) drawStartOver') > 0, 'drawn after the HUD, and never under the pause card');
});

test('a child who walks in during How to play is in ; after GO nobody is added, and the door closes in the shell and in the tracker', () => {
  /* the shell: joined fills only until GO */
  assert.match(main, /if \(!joinLocked || !pose\.admit\) pose\.players\.forEach\(\(p, i\) => \{ if \(p\.present\) joined\.add\(i\); \}\)/);
  const begin = main.slice(main.indexOf('function beginPlay(){'), main.indexOf('const startEnv = '));
  assert.match(begin, /joinLocked = true;\s*if \(joined\.size\) pose\.admit = new Set\(\[\.\.\.joined\]\)/);
  assert.match(main, /pose\.admit = null; start = show = null; opening = null;/, 'the doors are open again when the round is over');
  /* and the results (and the plain card) list only who joined */
  assert.match(main, /const seats = \[\.\.\.joined\]\.filter\(i => i < players\)/);
});

test('the tracker: once `admit` names the seats, a stranger who walks in takes none; with `admit` null, anyone steps in as ever', () => {
  const lib = { sizeOf, seated, CLOSE, STAY: STAY_CLOSE, WATCH_AFTER, headOf };
  const run = (admit) => {
    rig.resetPose(pose); pose.cap = 4; pose.admit = admit;
    const world = rig.makeWorld('3m', 2, {}), feeder = new rig.Feeder(pose, lib, { assist: false, cap: 4 });      /* (the tracker alone decides who joins: no assist) */
    for (let i = 0; i < 90; i++){ world.step(1 / 30, null, null); feeder.step(world, 1 / 30); }
    const out = pose.players.map(p => !!p.present); pose.admit = null; return out;
  };
  assert.equal(run(null).filter(Boolean).length, 3, 'all three join as ever');
  const some = run(new Set([0, 1]));
  assert.equal(some.filter(Boolean).length, 2, 'only the admitted seats fill'); assert.ok(!some[2] && !some[3]);
  assert.equal(run(new Set()).filter(Boolean).length, 0);
});

test('the avatars\' arms read bigger than the child\'s: a raised arm goes higher, an arm out sideways comes up, straight down stays down', () => {
  assert.ok(ARM_GAIN > 1.3);
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, v: 1 }));
  const set = (i, x, y) => { lm[i] = { x, y, v: 1 }; };
  set(L.L_SHOULDER, 0.45, 0.4); set(L.R_SHOULDER, 0.55, 0.4);
  /* the right arm held out sideways (90 degrees from down), the left straight down */
  set(L.R_ELBOW, 0.55 + 0.05, 0.4); set(L.R_WRIST, 0.55 + 0.1, 0.4);
  set(L.L_ELBOW, 0.45, 0.4 + 0.05); set(L.L_WRIST, 0.45, 0.4 + 0.1);
  const out = armsBigger(lm, ARM_GAIN, 1, 1);
  assert.ok(out[L.R_WRIST].y < 0.4 - 0.02, 'the sideways arm lifts above the shoulder');
  assert.ok(Math.abs(out[L.L_WRIST].x - 0.45) < 1e-9 && out[L.L_WRIST].y > 0.4 + 0.09, 'straight down is still straight down');
  assert.equal(lm[L.R_WRIST].y, 0.4, 'the child\'s own landmarks are never changed');
  assert.equal(armsBigger(null), null);
  /* the arm keeps its length */
  const len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  assert.ok(Math.abs(len(out[L.R_SHOULDER], out[L.R_ELBOW]) - 0.05) < 1e-9 && Math.abs(len(out[L.R_ELBOW], out[L.R_WRIST]) - 0.05) < 1e-9);
});

test('Play again: the blur and the wash come in, or are there from the first frame, and clear gently on GO as the HUD comes in; after the window there is none', () => {
  const run = new StartRun({ how: false, sound: recorder() });
  assert.equal(run.veil, 0); run.step(START.againReady); assert.ok(run.veil > 0.99); assert.equal(run.hudAlpha, 0);
  while (run.t < run.times.go - 1e-6) run.step(DT);
  run.step(START.coverOut / 2); assert.ok(run.veil > 0.2 && run.veil < 0.8, 'halfway clear: ' + run.veil);
  run.step(START.coverOut / 2 + DT); assert.ok(run.veil < 0.02 && run.hudAlpha > 0.95);
  run.step(0.1); assert.ok(run.done);
  assert.equal(new StartRun({ how: false, blurred: true }).veil, 1, 'under the fading end of the last round (0228)');
  const first = new StartRun({ how: true }); for (let i = 0; i < 60 * 9; i++){ first.step(DT); assert.equal(first.veil, 0, 'the window has landed on the game itself: no blur, ever'); }
});

test('main.js wiring (0230): every fresh round takes the window over from the page (not after the song picker, 0193, nor Play again, 0228), and the page\'s copy goes only once the canvas has the same picture', () => {
  const startRound = main.slice(main.indexOf('function startRound(){'), main.indexOf('function beginPlay(){'));
  assert.match(startRound, /const viaPicker = fromPicker; fromPicker = false;\s*if \(!launch\.el && !viaPicker && !playAgain\) launch\.begin\(\{ g: game, under: screenNow\(\), sting: false \}\);\s*const art = viaPicker \|\| playAgain \? null : launch\.takeCover\(\);/);
  assert.equal((main.match(/fromPicker = true/g) || []).length, 1, 'only the song picker skips it');
  assert.match(startRound, /new StartRun\(\{ how: !playAgain && !viaPicker, own: !!game\.ownStart, sound: StartRun\.soundOf\(sfx\), blurred: playAgain, lines: linesOf\(hw\), wait: !keep && joins\(\), entrance: game\.entrance \}\)/);
  assert.match(startRound, /show = art \? new WindowShow\(\{ start, art, preview: demo, fresh: \(\) => \(demo \? newRound\(\) : inst\) \}\) : null;/, 'the round that is played is a fresh one, never the one the preview used');
  assert.match(main, /show\.draw\(c, W, H, startEnv\(\)\)\)\{\s*if \(launch\.el\) launch\.release\(true\);/);
});

test('the creator kit: a sandboxed game says what to show in How to play, and its frame is asked for without stepping it', () => {
  const rt = readFileSync(new URL('../kit/runtime/main.js', import.meta.url), 'utf8'), sb = readFileSync(new URL('../src/services/sandbox.js', import.meta.url), 'utf8');
  assert.match(rt, /how: call\('howTo'\)/);
  assert.match(sb, /startStep\(dt, W, H\)\{ this\._ask\(dt, W, H, 'idle'\); \}/); assert.match(sb, /howTo\(\)\{/);
});

/* 0096 (owner, 2026-12-03): "When the screen shows 'ready set go', I want the avatars and instructions to be gone completely, so that all you see is ready set go." */
test('Ready Set GO! stand alone: the window has grown into the game before Ready... stamps in', () => {
  const T = timesFor({ how: true }); assert.ok(T.zoom + START.winZoom < T.ready);
  assert.match(main, /if \(show && start\.t < start\.times\.enter\) show\.step\(dt, W, H\);/); assert.equal(T.enter, T.ready, 'no entrance: Ready... comes as the window has landed');
});

test('a game with an entrance: its players come on after the window has grown and before Ready..., the first time only', () => {
  const T = timesFor({ entrance: 5 }), plain = timesFor({}), run = new StartRun({ entrance: 5 }), seen = [];
  assert.equal(T.enter, plain.ready); assert.ok(Math.abs(T.ready - plain.ready - 5) < 1e-9 && T.enter > T.zoom + START.winZoom);
  assert.equal(run.entering, null, 'not during How to play'); while (!run.went){ run.step(1 / 30); if (run.entering != null) seen.push(run.entering); }
  assert.equal(seen[0], 0, 'its first picture is what the window grows into'); assert.ok(seen.at(-1) > 4.9 && seen.at(-1) < 5); assert.equal(run.entering, null);
  const again = new StartRun({ how: false, entrance: 5 }); assert.equal(again.times.go, timesFor({ how: false }).go); again.step(0.1); assert.equal(again.entering, null, 'Play again starts at once');
  assert.match(main, /inst\.entering = start\.entering;/);
});

test('the first move card comes after GO! has lifted (0096: Ready, Set, GO stand alone; 0109: then the card)', () => {
  assert.match(main, /if \(mode === 'play' && inst && !paused && \(!start \|\| start\.done\)\) drawMoveCard\(c, W, H, dt\);/);
  assert.doesNotMatch(main, /start\.went\)\) drawMoveCard/);
});

test('0194: the blurred world before GO is redrawn at most 10 times a second (a 3D world is costly), every frame once it clears', () => {
  assert.match(main, /startBackdrop\(W, H, \(cc, w2, h2\) => inst\.draw\(cc, w2, h2\), start\.went \? 0 : 0\.1\)/);
  assert.match(readFileSync(new URL('../src/games/round-start.js', import.meta.url), 'utf8'), /now - at < hold \* 1000\) return off;/);
});

test('0197: a game with more than one rule shows them one after another (Cubo doing each move, and its line), and How to play is long enough for each', () => {
  const hw = howOf({ howTo: () => ({ move: 'jump', text: 'Jump to roll, lean to go', steps: [{ move: 'jump', text: 'Jump to roll!' }, { move: 'lean', text: 'Lean to go!' }] }) });
  assert.deepEqual(linesOf(hw).map(l => l.text), ['Jump to roll!', 'Lean to go!']);
  assert.deepEqual(linesOf(howOf({ howTo: () => ({ move: 'jump', text: 'Jump!' }) })).map(l => l.text), ['Jump!'], 'one rule: one line');
  assert.equal(stepAt(0, hw.steps), 0); assert.equal(stepAt(START.lineAt + 0.1, hw.steps), 0); assert.equal(stepAt(START.lineAt + START.step + 0.1, hw.steps), 1); assert.equal(stepAt(60, hw.steps), 1);
  for (const lines of [[{}, {}], [{}, { secs: 4 }, {}]]) assert.ok(timesFor({ lines }).still >= START.lineAt + lines.reduce((a, l) => a + (l.secs || START.step), 0) - 1e-9, 'each rule has its whole step');
  const own = { steps: [{ move: 'run', secs: 4 }, { move: 'lean' }] }; assert.equal(lineAt(START.lineAt + 3.9, own).move, 'run'); const l = lineAt(START.lineAt + 4.5, own); assert.ok(l.move === 'lean' && Math.abs(l.at - 0.5) < 1e-9);
  assert.equal(timesFor({ how: false, lines: [{}, {}] }).ready, timesFor({ how: false }).ready, 'Play again: no steps');
  assert.match(readFileSync(new URL('../src/games/snowman-rescue/game.js', import.meta.url), 'utf8'), /steps: \[\{ move: 'jump', text: 'Jump to roll!', secs: 3 \}, \{ move: 'lean'/);
});

test('the world behind Ready, Set, GO! stands exactly where the game has it: on GO only the blur clears, nothing zooms or drifts', () => {
  const calls = [], c = new Proxy({ filter: 'none' }, { get: (o, k) => k in o ? o[k] : (...a) => { calls.push([k, ...a]); return { addColorStop(){} }; }, set: (o, k, v) => { o[k] = v; return true; } });
  const world = {};
  for (const veil of [1, 0.5, 0.01, 0]) drawStartWorld(c, 1920, 1080, veil, { backdrop: world, light: true });
  const drawn = calls.filter(q => q[0] === 'drawImage');
  assert.ok(drawn.length >= 4);
  for (const q of drawn) assert.deepEqual(q.slice(1), [world, 0, 0, 1920, 1080]);
  assert.ok(!calls.some(q => ['scale', 'translate', 'transform', 'setTransform'].includes(q[0])));
});

test('the game\'s own players are there from Ready: only the hand orbs wait for GO', () => {
  const startRound = main.slice(main.indexOf('function startRound(){'), main.indexOf('function beginPlay(){'));
  assert.match(startRound, /\n  showPlayers\(\);/); assert.ok(!/hidePlayers\(\)|hidePlayers = true/.test(startRound));
  assert.match(main, /fxState\.noHands = .* \|\| !!\(start && !start\.went\);/);
});

test('after a pause 3, 2, 1 is counted before anything moves (0302): the game, its clock and its song wait, and a pause before GO needs none', () => {
  const said = (left) => { const { c, t } = words(); drawCountBack(c, W, H, left); return t.join(''); };
  assert.match(said(START.back - 0.5), /3/); assert.match(said(1.5), /2/); assert.match(said(0.5), /1/);
  const resume = main.slice(main.indexOf('function resume(){'), main.indexOf('let pauseVeil'));
  assert.match(resume, /if \(!start \|\| start\.went\)\{ backIn = START\.back;/);
  assert.equal([...main.matchAll(/\bresume(\(\);|,)/g)].length >= 2, true, 'Keep playing and Back both come back this way');
  assert.match(main, /if \(mode === 'play' && backIn && !lost && !padWait\)\{[^}]*\} else if \(mode === 'play' && inst && !paused && !lost && !padWait\)\{/, 'the game is not stepped while it counts');
  assert.match(main, /!padWait && !backIn\) songPlayer\.resume\(\); else songPlayer\.pause\(\);/, 'nor does its song run');
});
