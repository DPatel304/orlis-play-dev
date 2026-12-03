/* The standard start of every round (decision 0091): How to play, Ready... Set... GO!, the game's clock and song on GO, play again, Rocket Race's own countdown,
   late joiners wait. The shell's choices are pure here (round-start.js); main.js's wiring is read from its source, as the other shell tests do.
   0095 changed How to play to layout C, "Cubo shows you" (docs/launch/calm-mock/): no game name, no move card, no bubble; Cubo doing the move, the hint as one plain line, the children small along
   the bottom with no names; its background is the launch cover softening. The tests that asserted the old name / card / names are changed below, each with a note. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { StartRun, START, SIZE, timesFor, howOf, Opening, armsBigger, ARM_GAIN, rowXs, drawStartOver, drawStartWorld, drawCover } from '../src/games/round-start.js';
import popParty from '../src/games/pop-party.js';
import rocketRace, { BLAST, SPURTS } from '../src/games/rocket-race.js';
import leafPile from '../src/games/leaf-pile.js';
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
  assert.match(loop, /start\.hw = howOf\(inst\);\s*try \{ inst\.startStep && inst\.startStep\(dt, W, H\)/);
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
  assert.match(begin, /music\.start\(game\.music\)/); assert.match(begin, /songPlayer\.start\(game\.id\)/);
  const startRound = main.slice(main.indexOf('function startRound(){'), main.indexOf('function beginPlay(){'));
  assert.ok(!/songPlayer\.start\(/.test(startRound) && !/music\.start\(/.test(startRound), 'not in startRound');
  const toGame = main.slice(main.indexOf('function toGame(g){'), main.indexOf('/* Who\'s who, once a session'));
  assert.ok(!/music\.start\(/.test(toGame), 'not when the game is picked');
  /* GO is the only caller */
  assert.equal([...main.matchAll(/beginPlay\(\)/g)].length, 3, 'defined, called on the GO frame, and called at once for a game with no wait');
});

test('play again skips How to play: Ready, Set, GO! over the blurred world; the buttons that mean it say so', () => {
  assert.match(main, /playAgain = againNext; againNext = false/);
  assert.match(main, /new StartRun\(\{ how: !playAgain,/);
  assert.equal([...main.matchAll(/againNext = true; toGame\(game\)/g)].length, 2, 'the results stage\'s Play again and the plain results card\'s');
  const again = new StartRun({ how: false, sound: recorder() });
  const { c, t } = words(); again.step(1.0);
  drawStartOver(c, W, H, again, { name: 'Pop Party', how: { move: 'reach', text: 'Pop the balloons!' }, kids: [] });
  assert.ok(!t.includes('Pop Party') && !t.includes('Pop the balloons!'), 'no name, no line');
  assert.ok(t.some(s => s.startsWith('Ready')), 'Ready... is up at 1 s');
  const first = new StartRun({ how: true, sound: recorder() }); first.step(2);
  const w2 = words(); drawStartOver(w2.c, W, H, first, { name: 'Pop Party', how: { move: 'reach', text: 'Pop the balloons!' }, kids: [] });
  assert.ok(w2.t.includes('Pop the balloons!') && !w2.t.includes('Pop Party'), 'the first round has its How to play (0095: the line, and no name: it was on the cover)');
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

test('no move card or hint covers the opening of play when How to play showed them; later moves and words still come', () => {
  const o = new Opening({ move: 'reach', text: 'Pop the balloons!' });
  assert.equal(o.card('reach'), null, 'the same move: no card');
  assert.equal(o.card(null), null);
  assert.equal(o.card('reach'), null, 'asked again later with nothing else between: still the move they were shown');
  assert.equal(o.card('freeze'), 'freeze', 'a different move comes in');
  assert.equal(o.card('reach'), 'reach', 'and after that the same move is a card as always');
  const o2 = new Opening({ move: 'reach', text: 'Pop the balloons!' });
  const spec = { score: [], words: { text: 'Pop the balloons!', t: 0 } };
  assert.equal(o2.words(spec).words, null, 'the same words: gone');
  const next = { score: [], words: { text: 'Giant balloon!', t: 0 } };
  assert.equal(o2.words(next).words.text, 'Giant balloon!', 'new words arrive');
  assert.equal(o2.words(spec).words.text, 'Pop the balloons!', 'and once released the old words are words like any');
  /* Leaf Pile: the sweep card is How to play's; the jump card still slides in later */
  pose.players.forEach((p, i) => { p.present = i < 2; });
  const lp = leafPile.create(2), lo = new Opening(howOf(lp));
  assert.equal(lo.card(lp.card()), null, 'the sweep, at the start');
  lp.t = 100; assert.equal(lo.card(lp.card()), lp.card() && 'jump', 'the jump later');
  /* a game whose card goes quiet between asks (Rocket Race: none until the last second of the countdown) keeps its first card away */
  const rr = rocketRace.create(2), ro = new Opening(howOf(rr));
  assert.equal(ro.card(null), null); rr.t = BLAST - 0.5; assert.equal(ro.card(rr.card()), null, 'the arms card is How to play\'s');
  /* an Opening with nothing shown is a no-op */
  const none = new Opening({ move: null, text: null }); assert.equal(none.card('reach'), 'reach'); assert.equal(none.words(spec), spec);
  /* the shell uses both */
  assert.match(main, /want = opening\.card\(want\)/); assert.match(main, /spec = opening\.words\(spec\)/);
  assert.match(main, /opening = new Opening\(start \? start\.hw : null\)/);
});

test('the move card is not drawn, nor the HUD, before GO; the avatars, the line and the lettering are over everything', () => {
  assert.match(main, /if \(start && !start\.went\) return;\s*\/\* \(before GO the start screen is all there is/);
  assert.match(main, /&& \(!start \|\| start\.went\)\) drawMoveCard/);
  assert.ok(main.indexOf('drawHUD(dt);\n  if (startEnvNow && start) drawStartOver') > 0, 'drawn after the HUD');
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
  run.step(START.clear + DT); assert.ok(run.veil < 0.02, 'the blur has cleared');
  assert.ok(run.hudAlpha > 0.95);
  run.step(START.away); assert.ok(run.away > 0.99, 'all gone');
  run.step(START.goShown + START.goLift + 0.1); assert.ok(run.done);
});

test('How to play (0095, layout C) draws the line and the children small along the bottom, with no game name and no child\'s name; rowXs centres them (changed from 0091: it drew the name and the names)', () => {
  const run = new StartRun({ how: true, sound: recorder() }); run.step(3);
  const { c, t } = words();
  const kids = [0, 1, 2].map(i => ({ seat: i, name: ['Maya', 'Leo', 'Ava'][i], look: null, lm: null }));
  kids.forEach((k, i) => run.arrive(k.seat, i));
  drawStartWorld(c, W, H, run, { backdrop: null, kids });
  drawStartOver(c, W, H, run, { name: 'Pop Party', how: { move: null, text: 'Pop the balloons!' }, kids });
  assert.ok(t.includes('Pop the balloons!'), 'the one plain line');
  for (const s of ['Pop Party', 'Maya', 'Leo', 'Ava']) assert.ok(!t.includes(s), 'not drawn: ' + s);
  const xs = rowXs(3); assert.deepEqual(xs.map(Math.round), [630, 960, 1290]);
  assert.equal(Math.round(rowXs(1)[0]), 960); assert.ok(rowXs(4).every(x => x > 100 && x < 1820));
  assert.ok(SIZE.avatar <= 200, 'the children are small'); assert.ok(SIZE.cuboH[0] >= 500, 'and Cubo is large');
  /* GO!'s lettering is the biggest: the lettering is drawn at 1.32 of Finished!'s size, Ready 0.92, Set 1.0 */
  assert.deepEqual([START.stamp.ready, START.stamp.set, START.stamp.go], [0.92, 1.0, 1.32]);
});

/* a canvas that counts what is drawn on it, so a test can tell Cubo is on the screen (kids: none) */
const counting = () => { const n = { paths: 0, texts: [] }; const c = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'fill' || k === 'stroke' ? () => { n.paths++; } : k === 'fillText' || k === 'strokeText' ? (s) => { n.texts.push(String(s)); } : () => {}, set: () => true }); return { c, n }; };

test('How to play shows Cubo large in the middle doing the game\'s first move (the move card\'s own drawings), the hint as one line under him, nothing else: no card, no bubble, no name, no HUD (0095)', () => {
  const src = readFileSync(new URL('../src/games/round-start.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/drawCard|sayBubble|gameName|nameTag/.test(src), 'no card, no bubble, no name in the code');
  assert.match(src, /cuboFigure\(c, 0, 0, cuboH, hw\.move \|\| 'wave'/, 'Cubo, in the game\'s first move, or waving');
  const run = new StartRun({ how: true, sound: recorder() }); run.step(3);
  const withMove = counting(); drawStartOver(withMove.c, W, H, run, { how: { move: 'reach', text: 'Pop the balloons!' }, kids: [] });
  assert.ok(withMove.n.paths > 15, 'Cubo is drawn: ' + withMove.n.paths);
  assert.deepEqual(withMove.n.texts, ['Pop the balloons!', 'Pop the balloons!'], 'and the line (outline, then fill): no bubble, no icon, no name');
  /* a game with no move: Cubo waves (still drawn) */
  const none = counting(); drawStartOver(none.c, W, H, run, { how: { move: null, text: null }, kids: [] });
  assert.ok(none.n.paths > 15, 'no move: Cubo waves'); assert.deepEqual(none.n.texts, []);
  /* every move the cards support can be shown */
  for (const move of ['reach', 'sweep', 'scrub', 'flap', 'jump', 'wave', 'run', 'dance', 'freeze', 'lift', 'clap', 'hug', 'squat', 'march', 'lean', 'duck', 'side', 'stomp']){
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

test('the cover is the background (0095): it softens over 0.8 s (the title fading inside the blur), stays softened through Ready and Set, clears on GO and crosses into the live game over 0.5 s', () => {
  assert.equal(START.coverSoft, 0.8); assert.equal(START.coverOut, 0.5);
  assert.equal(timesFor({ how: true, cover: true }).fadeIn, 0.8); assert.equal(timesFor({ how: true }).fadeIn, START.howFadeIn, 'with no cover the world blurs in as before');
  const cover = { art: { id: 'art' }, cover: { id: 'cover' }, soft: { id: 'soft' }, w: 1920, h: 1080, scale: 1.01, rate: 0.002 };
  const run = new StartRun({ how: true, sound: recorder(), cover });
  assert.equal(run.cover, cover); assert.equal(run.into, 0); assert.equal(run.veil, 0); assert.equal(run.coverAlpha, 1);
  /* what is drawn, with the alpha each is drawn at */
  const log = (r) => { const out = []; let alpha = 1; const stack = [];
    const c = new Proxy({}, { get: (_, k) => k === 'drawImage' ? (im) => out.push([im.id, +alpha.toFixed(3)]) : k === 'save' ? () => stack.push(alpha) : k === 'restore' ? () => { alpha = stack.pop(); } : () => {}, set: (_, k, v) => { if (k === 'globalAlpha') alpha = v; return true; } });
    drawCover(c, W, H, r); return out; };
  const l0 = log(run); assert.deepEqual(l0.map(x => x[0]), ['soft', 'art', 'cover'], 'at the start: the sharp cover on top, whole');
  assert.ok(l0.every(x => x[1] > 0.99));
  run.step(0.3); const mid = log(run); assert.ok(mid.find(x => x[0] === 'cover')[1] < 0.9 && mid.find(x => x[0] === 'cover')[1] > 0.05, 'on the way: the title is going: ' + JSON.stringify(mid));
  run.step(1.2); const soft = log(run);
  assert.deepEqual(soft.map(x => x[0]), ['soft'], 'softened: only the soft copy (the sharp art and the title are gone)');
  assert.ok(run.veil > 0.99 && run.into > 0.99);
  while (run.t < run.times.go - 1e-6) run.step(DT);
  assert.equal(run.coverAlpha, 1, 'the cover stays whole through Ready and Set');
  assert.deepEqual(log(run).map(x => x[0]), ['soft']);
  run.step(0.25); assert.ok(run.veil < 0.5, 'the blur is clearing');
  const clearing = log(run); assert.ok(clearing.some(x => x[0] === 'art'), 'the sharp art comes back as it clears'); assert.ok(!clearing.some(x => x[0] === 'cover'), 'but the title does not: it is gone for good');
  assert.ok(run.coverAlpha < 1 && run.coverAlpha > 0, 'and the cover is crossing into the game');
  run.step(START.coverOut); assert.equal(run.coverAlpha, 0, 'the game is all there is');
  assert.deepEqual(log(run), [], 'nothing of the cover is drawn once it has crossed');
  /* the drift carries on from where the page's drift had got to */
  const r2 = new StartRun({ how: true, sound: recorder(), cover }); r2.step(1);
  const seen = []; const c2 = new Proxy({}, { get: (_, k) => k === 'scale' ? (x) => seen.push(x) : () => {}, set: () => true }); drawCover(c2, W, H, r2);
  assert.ok(Math.abs(seen[0] - (1.01 + 0.002 * 1)) < 1e-9, 'it starts at the page\'s scale and keeps the same slow rate: ' + seen[0]);
  /* a round with no cover draws no cover */
  const none = new StartRun({ how: true, sound: recorder() }); assert.equal(none.cover, null); assert.deepEqual(log(none), []);
});

test('main.js wiring of the cover (0095): the shell takes the picture over as the round is made, paints it on the game\'s canvas, then drops the page\'s copy (one picture, no jump); the live game is drawn only once the cover starts to cross', () => {
  const startRound = main.slice(main.indexOf('function startRound(){'), main.indexOf('function beginPlay(){'));
  assert.match(startRound, /const cover = !playAgain && launch\.el \? launch\.takeCover\(\) : null;\s*if \(!cover\) launch\.release\(\);/);
  assert.match(startRound, /new StartRun\(\{ how: !playAgain, own: !!game\.ownStart, sound: StartRun\.soundOf\(sfx\), cover \}\)/);
  const tick = main.slice(main.indexOf('if (startEnvNow && start.cover && start.coverAlpha > 0){'), main.indexOf("if (mode === 'play' && inst && !paused && (!start || start.went)) drawMoveCard"));
  assert.ok(tick.indexOf('if (start.coverAlpha < 1) inst.draw(c, W, H);') < tick.indexOf('drawStartWorld(c, W, H, start'), 'the live game goes under the cover');
  assert.ok(tick.indexOf('drawStartWorld(c, W, H, start') < tick.indexOf('launch.drop()'), 'the page\'s copy goes only after the canvas has the same picture');
  assert.ok(!/backdrop/.test(tick.slice(0, tick.indexOf('else if (startEnvNow && start.veil'))), 'the cover path draws no live backdrop (no per-frame game render under How to play)');
  assert.match(main, /else if \(startEnvNow && start\.veil > 0\.002\)/, 'a round with no cover blurs the live world in as before');
  assert.match(main, /const startEnvNow = mode === 'play' && inst && start \? startEnv\(\) : null;/);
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
