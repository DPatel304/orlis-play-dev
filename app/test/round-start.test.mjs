/* The standard start of every round (decision 0091): How to play, Ready... Set... GO!, the game's clock and song on GO, play again, Rocket Race's own countdown,
   late joiners wait. The shell's choices are pure here (round-start.js); main.js's wiring is read from its source, as the other shell tests do.
   0095 changed How to play to layout C, "Cubo shows you" (docs/launch/calm-mock/): no game name, no move card, no bubble; Cubo doing the move, the hint as one plain line, the children small along
   the bottom with no names; its background is the launch cover softening. The tests that asserted the old name / card / names are changed below, each with a note. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { StartRun, START, SIZE, timesFor, howOf, goalOf, linesOf, stepAt, Opening, armsBigger, ARM_GAIN, rowXs, drawStartOver, drawStartWorld, drawCover } from '../src/games/round-start.js';
import popParty from '../src/games/pop-party/game.js';
import rocketRace, { BLAST, SPURTS } from '../src/games/rocket-race.js';
import leafPile from '../src/games/leaf-pile/game.js';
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

test('the timeline: How to play about 5 s, then Ready, Set, GO! a gap apart; play again is Ready, Set, GO! over the blurred world (about 2.5 s)', () => {
  const f = timesFor({ how: true });
  assert.equal(f.ready, START.howReady); assert.ok(f.ready >= 5 && f.ready <= 6, 'How to play lasts about 5 s');
  assert.ok(Math.abs(f.set - f.ready - START.gap) < 1e-9 && Math.abs(f.go - f.set - START.gap) < 1e-9);
  assert.ok(f.go - f.ready < 1.6, 'Ready, Set and GO! take about 2.2 s with GO!\'s own hold after');
  const a = timesFor({ how: false });
  assert.ok(a.go < 2.2 && a.ready < 0.5, 'play again: no How to play');
  assert.ok(a.done > a.go && a.done - 0 < 3.1, 'about 2.5 s with the lettering');
});

test('the sounds: three rising beeps and the horn, each once, in order, and a whoosh when the avatars rise', () => {
  const s = recorder(), run = new StartRun({ how: true, sound: s });
  let wentAt = null;
  for (let i = 0; i < 60 * 9; i++){ if (run.step(DT)) wentAt = run.t; }
  assert.deepEqual(s.log, ['whoosh', 'beep1', 'beep2', 'beep3', 'horn']);
  assert.ok(Math.abs(wentAt - run.times.go) < DT * 1.5, 'step() says so on the frame GO happens, once');
  /* no whoosh without How to play (nobody rises) */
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
  for (let i = 0; i < 60 * 12; i++){
    run.step(DT);
    if (run.t < run.times.go){ inst.startStep && inst.startStep(DT, W, H); assert.equal(inst.t, 0, 'the game\'s clock `t` stays at 0'); assert.ok(inst.score.every(v => !v), 'no scores'); continue; }
    if (t0 == null) t0 = run.t;
    inst.step(DT, W, H); steps++;
  }
  assert.ok(steps > 60 * 4 && inst.t > 4, 'from GO the clock runs');
  /* and in main.js the game is only stepped in the branch where the start is over: How to play, Ready and Set only keep its world drifting */
  const loop = main.slice(main.indexOf('if (start && !start.done){ if (start.step(dt)) beginPlay(); }'), main.indexOf('if (mode === \'outro\' && inst && inst.outro'));
  assert.ok(loop.indexOf('else if (start && !start.went)') > 0 && loop.indexOf('else if (start && !start.went)') < loop.indexOf('inst.step(dt, W, H)'), 'the game\'s step comes after the branch that holds it');
  assert.match(loop, /start\.hw = howNow\(\);[\s\S]{0,400}?try \{ inst\.startStep && inst\.startStep\(dt, W, H\)/);
  assert.ok(!/roundLeft -= dt/.test(loop.slice(0, loop.indexOf('else if (start && !start.went)'))), 'the round clock cannot run before it');
});

test('pausing the start: the run is only stepped while the game is not paused, lost or waiting on a phone, and the pause by gesture and "Still there?" wait for GO', () => {
  const play = main.slice(main.indexOf("if (mode === 'play' && inst && !paused && !lost && !padWait){"));
  assert.ok(play.indexOf('start.step(dt)') > 0 && play.indexOf('start.step(dt)') < play.indexOf('inst.step(dt, W, H)'));
  assert.match(main, /if \(mode !== 'play' \|\| paused \|\| \(start && !start\.went\) \|\| !game\.pauseHold/);
  assert.match(main, /if \(!game\.idleAfter \|\| paused \|\| padWait \|\| \(start && !start\.went\)/);
  /* the remote's Back still pauses in a round (the start is a round) */
  assert.match(main, /if \(mode === 'play' && !lost\)\{ if \(paused\)/);
});

test('the song and the music start on GO, not when the card or the round is made', () => {
  const begin = main.slice(main.indexOf('function beginPlay(){'), main.indexOf('function startEnv(){'));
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
  assert.equal([...main.matchAll(/againNext = true; toGame\(game\)/g)].length, 2, 'the results stage\'s Play again and the plain results card\'s');
  const again = new StartRun({ how: false, sound: recorder() });
  const { c, t } = words(); again.step(1.0);
  drawStartOver(c, W, H, again, { name: 'Pop Party', how: { move: 'reach', text: 'Pop the balloons!' }, kids: [] });
  assert.ok(!t.includes('Pop Party') && !t.includes('Pop the balloons!'), 'no name, no line');
  assert.ok(t.some(s => s.startsWith('Ready')), 'Ready... is up at 1 s');
  const first = new StartRun({ how: true, sound: recorder() }); first.step(2);
  const w2 = words(); drawStartOver(w2.c, W, H, first, { name: 'Pop Party', how: { move: 'reach', text: 'Pop the balloons!' }, kids: [] });
  assert.ok(w2.t.includes('Pop the balloons!') && w2.t.includes('Pop Party'), 'the first round has its How to play: the line, and the game\'s name at the top (0194)');
});

test('Rocket Race: its own countdown is its GO (no Ready, Set, GO!), and its song file starts with the countdown, so there is no second one', () => {
  assert.equal(rocketRace.ownStart, true);
  const f = timesFor({ how: true, own: true });
  assert.equal(f.ready, f.go); assert.equal(f.set, f.go);
  const s = recorder(), run = new StartRun({ how: true, own: true, sound: s });
  for (let i = 0; i < 60 * 8; i++) run.step(DT);
  assert.deepEqual(s.log, ['whoosh'], 'no Ready, Set, GO! beeps and no horn: Cubo\'s countdown is the GO');
  const { c, t } = words(); drawStartOver(c, W, H, run, { name: 'Rocket Race', how: howOf(rocketRace.create(2)), kids: [] });
  assert.ok(!t.some(s => /Ready|Set|GO/.test(s)), 'no lettering');
  /* the song file: Cubo's countdown at 0 to 10 s, the song from "Blast off!": the round's first moment IS the countdown, so the game's clock and the song start together on GO */
  assert.equal(BLAST, 10); assert.equal(SPURTS[0].t0, 10);
  const first = SONG_DATA['rocket-race'].sections[0];
  assert.ok(first.t0 === 0, 'the file begins at the countdown');
  /* with no How to play (play again) there is nothing to wait for at all: the countdown starts at once */
  const again = new StartRun({ how: false, own: true, sound: recorder() }); again.step(0.0001);
  assert.ok(again.went, 'GO at once'); assert.equal(again.veil, 0, 'and no blur to clear');
  assert.match(main, /own: !!game\.ownStart/);
  assert.match(main, /if \(start\.went\) beginPlay\(\)/);
});

test('How to play shows each game\'s first move and words: the game\'s howTo(), else its card() and hud() words at the start', () => {
  assert.deepEqual({ move: 'reach', text: 'Pop the balloons!' }, (({ move, text }) => ({ move, text }))(howOf(popParty.create(1))));
  const rr = howOf(rocketRace.create(2));
  assert.equal(rr.move, 'flap'); assert.equal(rr.text, 'Wave your arms!');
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
  /* 0109: the move card is never held back: Opening has no card(), and the shell asks the game's card() straight */
  assert.equal(typeof o2.card, 'undefined', 'Opening no longer suppresses the first move card');
  const none = new Opening({ move: null, text: null }); assert.equal(none.words(spec), spec);
  assert.ok(!/opening\.card\(/.test(main), 'the shell does not pass the card through the opening');
  assert.match(main, /let want = !hud\.quiet && inst && inst\.card \? inst\.card\(\) : null;/);
  assert.match(main, /spec = opening\.words\(spec\)/);
  assert.match(main, /opening = new Opening\(start \? start\.hw : null\)/);
  /* every game that shows a move in How to play has that same move as its card() at the start of play: so the card slides in after GO */
  pose.players.forEach((p, i) => { p.present = i < 2; });
  const lp = leafPile.create(2); assert.equal(lp.card(), howOf(lp).move, 'Leaf Pile: the sweep card is the first card');
});

test('the move card is not drawn, nor the HUD, before GO; the avatars, the line and the lettering are over everything', () => {
  assert.match(main, /if \(start && !start\.went\) return;\s*\/\* \(before GO the start screen is all there is/);
  assert.match(main, /&& \(!start \|\| start\.done\)\) drawMoveCard/);
  assert.ok(main.indexOf('drawHUD(dt);\n  if (startEnvNow && start && !paused) drawStartOver') > 0, 'drawn after the HUD, and never under the pause card');
});

test('a child who walks in during How to play is in (an avatar rises for them); after GO nobody is added, and the door closes in the shell and in the tracker', () => {
  const run = new StartRun({ how: true, sound: recorder() });
  run.step(0.1); run.arrive(0, 0); run.arrive(1, 1);
  run.step(3); run.arrive(2, 2);
  assert.ok(run.arrived.get(2) >= 3, 'the third rises when they are seen, not at the start');
  assert.equal(run.arrived.get(0), START.riseAt); assert.ok(Math.abs(run.arrived.get(1) - START.riseAt - START.riseStep) < 1e-9);
  /* the shell: joined fills only until GO */
  assert.match(main, /if \(!joinLocked || !pose\.admit\) pose\.players\.forEach\(\(p, i\) => \{ if \(p\.present\) joined\.add\(i\); \}\)/);
  const begin = main.slice(main.indexOf('function beginPlay(){'), main.indexOf('function startEnv(){'));
  assert.match(begin, /joinLocked = true;\s*if \(joined\.size\) pose\.admit = new Set\(\[\.\.\.joined\]\)/);
  assert.match(main, /pose\.admit = null; start = null; opening = null;/, 'the doors are open again when the round is over');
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

test('the blur and the veil come in over the start and clear fast on GO; the name, card, line and avatars fly away; the HUD comes in as it clears', () => {
  const run = new StartRun({ how: true, sound: recorder() });
  assert.equal(run.veil, 0); run.step(2); assert.ok(run.veil > 0.99);
  assert.equal(run.away, 0); assert.equal(run.hudAlpha, 0);
  while (run.t < run.times.go - 1e-6) run.step(DT);
  run.step(START.coverOut + DT); assert.ok(run.veil < 0.02, 'the blur has cleared (gently: 0194)');
  assert.ok(run.hudAlpha > 0.95);
  run.step(START.away); assert.ok(run.away > 0.99, 'all gone');
  run.step(START.goShown + START.goLift + 0.1); assert.ok(run.done);
});

test('How to play (0095, layout C; 0194) draws the game\'s name, the line, how you win and the children small along the bottom, with no child\'s name; rowXs centres them', () => {
  const run = new StartRun({ how: true, sound: recorder() }); run.step(3);
  const { c, t } = words();
  const kids = [0, 1, 2].map(i => ({ seat: i, name: ['Maya', 'Leo', 'Ava'][i], look: null, lm: null }));
  kids.forEach((k, i) => run.arrive(k.seat, i));
  drawStartWorld(c, W, H, run, { backdrop: null, kids });
  drawStartOver(c, W, H, run, { name: 'Pop Party', players: '1–4 players', how: { move: null, text: 'Pop the balloons!', goal: 'Most points wins!' }, kids });
  assert.ok(t.includes('Pop the balloons!'), 'the one plain line');
  assert.ok(t.includes('Pop Party') && t.includes('1–4 players'), 'the game\'s name and how many play (0194, 0200)'); assert.ok(t.includes('Most points wins!'), 'how you win (0194)');
  for (const s of ['Maya', 'Leo', 'Ava']) assert.ok(!t.includes(s), 'not drawn: ' + s);
  const xs = rowXs(3); assert.deepEqual(xs.map(Math.round), [630, 960, 1290]);
  assert.equal(Math.round(rowXs(1)[0]), 960); assert.ok(rowXs(4).every(x => x > 100 && x < 1820));
  assert.ok(SIZE.avatar <= 200, 'the children are small'); assert.ok(SIZE.cuboH[0] >= 440 && SIZE.cuboH[0] > SIZE.nameS * 3, 'and Cubo is large (0200: a little smaller, under the big name)');
  /* GO!'s lettering is the biggest: the lettering is drawn at 1.32 of Finished!'s size, Ready 0.92, Set 1.0 */
  assert.deepEqual([START.stamp.ready, START.stamp.set, START.stamp.go], [0.92, 1.0, 1.32]);
});

/* a canvas that counts what is drawn on it, so a test can tell Cubo is on the screen (kids: none) */
const counting = () => { const n = { paths: 0, texts: [] }; const c = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'fill' || k === 'stroke' ? () => { n.paths++; } : k === 'fillText' || k === 'strokeText' ? (s) => { n.texts.push(String(s)); } : () => {}, set: () => true }); return { c, n }; };

test('How to play shows Cubo large in the middle doing the game\'s first move (the move card\'s own drawings), the hint as one line under him: no card, no bubble, no child\'s name, no HUD (0095)', () => {
  const src = readFileSync(new URL('../src/games/round-start.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/drawCard|sayBubble|nameTag/.test(src), 'no card, no bubble, no name tag in the code');
  assert.match(src, /cuboFigure\(c, 0, 0, cuboH, cur\.move \|\| 'wave'/, 'Cubo, in the game\'s first move (0197: this step\'s), or waving');
  const run = new StartRun({ how: true, sound: recorder() }); run.step(3);
  const withMove = counting(); drawStartOver(withMove.c, W, H, run, { how: { move: 'reach', text: 'Pop the balloons!' }, kids: [] });
  assert.ok(withMove.n.paths > 15, 'Cubo is drawn: ' + withMove.n.paths);
  assert.deepEqual(withMove.n.texts, ['Pop the balloons!', 'Pop the balloons!'], 'and the line (outline, then fill): no bubble, no icon, no name');
  /* a game with no move: Cubo waves (still drawn) */
  const none = counting(); drawStartOver(none.c, W, H, run, { how: { move: null, text: null }, kids: [] });
  assert.ok(none.n.paths > 15, 'no move: Cubo waves'); assert.deepEqual(none.n.texts, []);
  /* every move the cards support can be shown */
  for (const move of ['reach', 'sweep', 'scrub', 'flap', 'jump', 'wave', 'run', 'dance', 'wiggle', 'freeze', 'lift', 'clap', 'hug', 'squat', 'march', 'lean', 'duck', 'side', 'stomp']){
    const r = new StartRun({ how: true, sound: recorder() }); r.step(2.5); const k = counting(); drawStartOver(k.c, W, H, r, { how: { move, text: null }, kids: [] });
    assert.ok(k.n.paths > 15, move + ' is drawn');
  }
  /* nothing else on screen: the shell draws no HUD before GO */
  assert.match(main, /if \(start && !start\.went\) return;/);
});

test('Cubo\'s demonstration loops with the move card\'s own beat; Calmer motion stands him in the move\'s last drawing instead', () => {
  /* the same drawing at the same phase of the loop, a different one a drawing later: four drawings at 5 a second, so a loop is 0.8 s */
  const at = (t, calm = false) => { const r = new StartRun({ how: true, sound: recorder() }); r.step(t); const k = counting(); drawStartOver(k.c, W, H, r, { how: { move: 'jump', text: null }, kids: [], calm }); return k.n.paths; };
  assert.equal(at(3.0), at(3.0 + 0.8), 'a loop of four drawings is 0.8 s');
  assert.ok(new Set([3.0, 3.2, 3.4, 3.6].map(t => at(t))).size > 1, 'and the drawings differ within it');
  assert.equal(new Set([3.0, 3.2, 3.4, 3.6].map(t => at(t, true))).size, 1, 'Calmer motion: the same drawing all the time');
  assert.match(main, /calm: calmerMotion\(\)/);
});

test('the Orlis backdrop (the loading screen, 0117) fades early into the game\'s own world, blurred under a light wash (0194); on GO only the blur clears, gently (0.7 s, 0118), so the picture never changes', () => {
  assert.equal(START.coverOut, 0.7, 'a gentle clear (0118)');
  const art = { id: 'backdrop' }, world = { id: 'world' }, cover = { art, cover: null, soft: null, w: 1920, h: 1080, scale: 1, rate: 0, backdrop: true };
  const log = (r, env) => { const out = []; let alpha = 1; const stack = [];
    const c = new Proxy({}, { get: (_, k) => k === 'drawImage' ? (im) => out.push([im.id, +alpha.toFixed(3)]) : k === 'createLinearGradient' ? () => ({ addColorStop(){} }) : k === 'save' ? () => stack.push(alpha) : k === 'restore' ? () => { alpha = stack.pop(); } : () => {}, set: (_, k, v) => { if (k === 'globalAlpha') alpha = v; return true; } });
    drawStartWorld(c, W, H, r, env); return out; };
  for (const how of [true, false]){
    const run = new StartRun({ how, sound: recorder(), cover });
    assert.deepEqual(log(run, { backdrop: world, light: true }), [['backdrop', 1]], 'at first the backdrop, whole');
    assert.equal(run.veil, 1, 'and the world behind it is blurred from the start');
    run.step(START.coverFade / 2);
    const mid = log(run, { backdrop: world, light: true }); assert.equal(mid[0][0], 'world'); assert.ok(mid.some(([id, a]) => id === 'backdrop' && a > 0.05 && a < 0.95), 'halfway into the world: ' + JSON.stringify(mid));
    run.step(1); assert.ok(run.t < run.times.go); assert.deepEqual(log(run, { backdrop: world, light: true }).map(e => e[0]), ['world'], 'How to play happens over the game\'s world');
    while (run.t < run.times.go - 1e-6) run.step(DT);
    assert.ok(run.veil > 0.99, 'blurred until GO');
    run.step(0.35); assert.ok(run.veil > 0.2 && run.veil < 0.8, 'halfway clear: ' + run.veil);
    run.step(0.4); assert.ok(run.veil < 0.01, 'the game is all there is');
    /* a world that cannot be drawn keeps the plain backdrop until GO, then fades into the game (0117) */
    const plain = new StartRun({ how, sound: recorder(), cover });
    while (plain.t < plain.times.go - 1e-6){ plain.step(DT); assert.deepEqual(log(plain, {}), [['backdrop', 1]]); }
    plain.step(0.35); const a = log(plain, {}).find(e => e[0] === 'backdrop'); assert.ok(a && a[1] > 0.2 && a[1] < 0.8);
  }
  /* Play again (0228): no backdrop, and the world is blurred from the first frame, under the fading end of the last round */
  const again = new StartRun({ how: false, sound: recorder(), blurred: true });
  assert.equal(again.veil, 1); assert.deepEqual(new Set(log(again, { backdrop: world, light: true }).map(e => e[0])), new Set(['world']));
  /* a round with no picture draws none */
  const none = new StartRun({ how: true, sound: recorder() }); assert.equal(none.cover, null); assert.equal(none.coverAlpha, 0);
});

test('main.js wiring (0117, 0194): every fresh round takes the backdrop (not after the song picker, 0192, 0193, nor Play again, 0228), draws the game\'s world blurred under it with a light wash, then drops the page\'s copy; a game whose world is not ready keeps the backdrop (startOnBackdrop)', () => {
  const startRound = main.slice(main.indexOf('function startRound(){'), main.indexOf('function beginPlay(){'));
  assert.match(startRound, /const viaPicker = fromPicker; fromPicker = false;\s*if \(!launch\.el && !viaPicker && !playAgain\) launch\.begin\(\{ g: game, under: launch\.snapshot\(\), sting: false \}\);\s*const cover = viaPicker \|\| playAgain && !inst\.startOnBackdrop \? null : launch\.takeCover\(\);/);
  assert.match(main, /fromPicker = true;/); assert.equal((main.match(/fromPicker = true/g) || []).length, 1, 'only the song picker skips it');
  assert.ok(!/playAgain && launch\.el|launch\.release\(\)|fadeFrom/.test(startRound), 'no round goes without it');
  assert.match(startRound, /new StartRun\(\{ how: !playAgain && !viaPicker, own: !!game\.ownStart, sound: StartRun\.soundOf\(sfx\), cover, blurred: !!cover \|\| playAgain, steps: hw\.steps \? hw\.steps\.length : 1 \}\)/);
  const tick = main.slice(main.indexOf('if (startEnvNow && (start.veil > 0.002 || start.coverAlpha > 0)){'), main.indexOf("if (mode === 'play' && inst && !paused && (!start || start.done)) drawMoveCard"));
  assert.ok(tick.length > 0);
  assert.match(tick, /const bg = start\.cover && inst\.startOnBackdrop \? null : startBackdrop\(W, H, \(cc, w2, h2\) => inst\.draw\(cc, w2, h2\), start\.went \? 0 : 0\.1\)/);
  assert.ok(tick.indexOf("drawStartWorld(c, W, H, start, { backdrop: bg, light: true") > 0, 'the world, blurred, with the light wash');
  assert.ok(tick.indexOf('drawStartWorld(c, W, H, start') < tick.indexOf('launch.drop()'), 'the page\'s copy goes only after the canvas has the same picture');
  assert.match(main, /const startEnvNow = mode === 'play' && inst && start \? startEnv\(\) : null;/);
  const bd = readFileSync(new URL('../src/ui/backdrop.js', import.meta.url), 'utf8');
  assert.ok(!/fillText/.test(bd), 'no logo, no words of its own (0228)'); assert.match(bd, /tok\('--blue'/); assert.match(bd, /tok\('--violet'/);
  assert.ok(SIZE.cuboBase[0] - SIZE.cuboH[0] > SIZE.nameY + SIZE.nameS, 'the game\'s name sits above Cubo\'s head');
  assert.ok(SIZE.goalY > SIZE.lineY[0] + SIZE.lineS[0] * 0.6 && SIZE.goalY + SIZE.goalS < SIZE.base - SIZE.avatar * 0.8, 'how you win sits between the line and the children');
});

test('how you win (0194): the game\'s own words, else one for the kind of round; none for a story or a passive game', () => {
  assert.equal(howOf({ howTo: () => ({ move: 'reach', text: 'Hi', goal: 'Most apples wins!' }) }).goal, 'Most apples wins!');
  assert.equal(howOf({ howTo: () => ({ move: 'reach', text: 'Hi' }) }).goal, undefined, 'the shell fills it in');
  assert.equal(goalOf({ teamTotal: () => 0 }, { kids: 3 }), null, 'a team game says nothing (0200: redundant)');
  assert.equal(goalOf({}, { kids: 3, lowerWins: true }), 'Fastest wins!');
  assert.equal(goalOf({}, { kids: 3 }), 'Most points wins!');
  assert.equal(goalOf({}, { kids: 1 }), 'Get as many points as you can!');
  assert.equal(goalOf({ ending: () => 'story' }, { kids: 2 }), null);
  assert.equal(goalOf({}, { kids: 2, passive: true }), null);
  assert.equal(goalOf({ goal: 'Work together!' }, { kids: 2 }), 'Work together!');
  assert.equal(goalOf({ goal: false }, { kids: 2 }), null);
  assert.match(main, /function howNow\(\)\{\s*const h = howOf\(inst\);\s*if \(h\.goal === undefined\) h\.goal = goalOf\(inst,/);
});


test('a passive game, a story, shows How to play without avatars (no camera, nobody to copy)', () => {
  assert.match(main, /const seats = game\.passive \? \[\] : \[\.\.\.joined\]/);
});

test('the creator kit: a sandboxed game says what to show in How to play, and its frame is asked for without stepping it', () => {
  const rt = readFileSync(new URL('../kit/runtime/main.js', import.meta.url), 'utf8'), sb = readFileSync(new URL('../src/ui/sandbox.js', import.meta.url), 'utf8');
  assert.match(rt, /how: call\('howTo'\)/);
  assert.match(sb, /startStep\(dt, W, H\)\{ this\._ask\(dt, W, H, 'idle'\); \}/); assert.match(sb, /howTo\(\)\{/);
});

/* 0096 (owner, 2026-12-03): "When the screen shows 'ready set go', I want the avatars and instructions to be gone completely, so that all you see is ready set go." */
test('Ready Set GO! stand alone: How to play (Cubo, the line, the avatars) has faded away completely before Ready... stamps in', async () => {
  const { StartRun, START } = await import('../src/games/round-start.js');
  const run = new StartRun({ how: true, own: false });
  const at = (t) => { run.t = t; return run.howAlpha; };
  assert.equal(at(1), 1, 'How to play is up');
  assert.ok(at(run.times.ready - START.howOut / 2) < 1 && at(run.times.ready - START.howOut / 2) > 0, 'fading just before Ready');
  assert.equal(at(run.times.ready), 0, 'gone by Ready');
  assert.equal(at(run.times.set), 0, 'gone through Set');
  const own = new StartRun({ how: true, own: true }); own.t = 3;
  assert.equal(own.howAlpha, 1, 'a game with its own countdown (Rocket Race) keeps How to play up to its GO');
});

test('the first move card comes after GO! has lifted (0096: Ready, Set, GO stand alone; 0109: then the card)', () => {
  assert.match(main, /if \(mode === 'play' && inst && !paused && \(!start \|\| start\.done\)\) drawMoveCard\(c, W, H, dt\);/);
  assert.doesNotMatch(main, /start\.went\)\) drawMoveCard/);
});

test('0194: the blurred world before GO is redrawn at most 10 times a second (a 3D world is costly), every frame once it clears', () => {
  assert.match(main, /startBackdrop\(W, H, \(cc, w2, h2\) => inst\.draw\(cc, w2, h2\), start\.went \? 0 : 0\.1\)/);
  assert.match(readFileSync(new URL('../src/games/round-start.js', import.meta.url), 'utf8'), /now - at < hold \* 1000\) return off;/);
});

test('0197: a game with more than one rule shows them one after another (Cubo doing each move, its line, step dots), and How to play is longer by a step for each', () => {
  const hw = howOf({ howTo: () => ({ move: 'jump', text: 'Jump to roll, lean to go', steps: [{ move: 'jump', text: 'Jump to roll!' }, { move: 'lean', text: 'Lean to go!' }] }) });
  assert.deepEqual(linesOf(hw).map(l => l.text), ['Jump to roll!', 'Lean to go!']);
  assert.deepEqual(linesOf(howOf({ howTo: () => ({ move: 'jump', text: 'Jump!' }) })).map(l => l.text), ['Jump!'], 'one rule: one line');
  assert.equal(stepAt(START.lineAt + 0.1, 2), 0); assert.equal(stepAt(START.lineAt + START.step + 0.1, 2), 1); assert.equal(stepAt(60, 2), 1);
  assert.ok(Math.abs(timesFor({ steps: 2 }).ready - timesFor({}).ready - START.step) < 1e-9); assert.equal(timesFor({ how: false, steps: 2 }).ready, timesFor({ how: false }).ready, 'Play again: no steps');
  const texts = (t) => { const { c, n } = counting(); const run = new StartRun({ steps: 2 }); run.t = t; run.hw = hw; drawStartOver(c, 1920, 1080, run, {}); return n.texts; };
  assert.ok(texts(START.lineAt + 1).includes('Jump to roll!') && !texts(START.lineAt + 1).includes('Lean to go!'));
  assert.ok(texts(START.lineAt + START.step + 1).includes('Lean to go!') && !texts(START.lineAt + START.step + 1).includes('Jump to roll!'));
  for (const id of ['snowman-rescue', 'cubo-board']) assert.match(readFileSync(new URL(`../src/games/${id}/game.js`, import.meta.url), 'utf8'), /steps: \[\{ move: 'jump', text: 'Jump to roll!' \}, \{ move: 'lean'/);
});

test('how many play is next to the name on How to play (0200: one screen, not a loading card first)', async () => {
  const { playersLine } = await import('../src/ui/home-model.js');
  assert.equal(playersLine({ name: 'Keep It Up', minPlayers: 1, maxPlayers: 4 }), '1–4 players');
  assert.equal(playersLine({ name: 'Duel', minPlayers: 2, maxPlayers: 2 }), '2 players');
  assert.equal(playersLine({ name: 'Solo', minPlayers: 1, maxPlayers: 1 }), '1 player');
  assert.equal(playersLine({ name: 'A story', passive: true }), '');
  assert.match(main, /players: playersLine\(game, \{ cap: pose\.cap \}\)/);
});

test('the world behind How to play stands exactly where the game has it: on GO only the blur clears, nothing zooms or drifts', () => {
  const calls = [], c = new Proxy({ filter: 'none' }, { get: (o, k) => k in o ? o[k] : (...a) => { calls.push([k, ...a]); return { addColorStop(){} }; }, set: (o, k, v) => { o[k] = v; return true; } });
  const world = {};
  for (const [t, veil] of [[0, 1], [3, 1], [6, 0.5], [7, 0.01]]) drawStartWorld(c, 1920, 1080, { t, veil, cover: null }, { backdrop: world, light: true });
  const drawn = calls.filter(q => q[0] === 'drawImage');
  assert.ok(drawn.length >= 4);
  for (const q of drawn) assert.deepEqual(q.slice(1), [world, 0, 0, 1920, 1080]);
  assert.ok(!calls.some(q => ['scale', 'translate', 'transform', 'setTransform'].includes(q[0])));
});
