/* Big moments during play (decision 0092): two levels of words, the hint in the small bubble and the big moment in the lettering of Finished!, smaller, with a warning sound. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pose } from '../src/tracking/pose.js';
import { MOMENT, MomentRun, MomentSlot, momentLife, momentStamp, cleanMoment, quietHud } from '../src/games/moments.js';
import { finishedStamp } from '../src/games/round-end.js';
import { color } from '../src/games/assets/palette.js';
import popParty from '../src/games/pop-party/game.js';
import rocketRace, { FREEZES, FINALE } from '../src/games/rocket-race.js';
import leafPile, { GUST_WARN } from '../src/games/leaf-pile/game.js';
import skyPainter from '../src/games/sky-painter/game.js';
import keepItUp from '../src/games/keep-it-up/game.js';
import pteroFlight from '../src/games/ptero-flight/painted.js';

const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const main = read('../src/main.js'), sound = read('../src/audio/sound.js');
const DT = 1 / 30, W = 1920, H = 1080;

/* a canvas that remembers what was drawn: the font sizes, the texts, the colours */
const rec = () => {
  const log = { fonts: [], texts: [], fills: [], strokes: [] };
  const c = new Proxy({}, {
    get: (_, k) => k === 'measureText' ? (s) => ({ width: String(s).length * 0.55 * (+/(\d+)px/.exec(log.fonts.at(-1) || '100px')[1]) }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : k === 'fillText' || k === 'strokeText' ? (s) => { log.texts.push(String(s)); } : () => {},
    set: (_, k, v) => { if (k === 'font') log.fonts.push(String(v)); if (k === 'fillStyle') log.fills.push(v); if (k === 'strokeStyle') log.strokes.push(v); return true; }
  });
  return { c, log };
};
const px = (font) => +/(\d+)px/.exec(font)[1];

test('a big moment is the lettering of Finished!, 0.6 x its size, up in the middle, and a long line is set smaller to fit', () => {
  const fin = rec(); finishedStamp(fin.c, W, H, 1);
  const mo = rec(); momentStamp(mo.c, W, H, { text: 'Freeze!', t: 1, alpha: 1, grow: 1 });
  const ratio = px(mo.log.fonts.at(-1)) / px(fin.log.fonts.at(-1));
  assert.ok(Math.abs(ratio - MOMENT.size) < 0.02, `0.6 x the size of Finished!: ${ratio.toFixed(2)}`);
  assert.equal(MOMENT.size, 0.6);
  assert.deepEqual(mo.log.fills.slice(-1), fin.log.fills.slice(-1), 'the same white letters');
  assert.equal(fin.log.fills.at(-1), color('earth.snow'), 'white, not the games\' old yellow (0102)');
  assert.deepEqual(mo.log.strokes, fin.log.strokes, 'the same ink outline');
  assert.equal(fin.log.strokes.at(-1), color('shade.ink'), 'an ink outline, and no white edge');
  assert.ok(MOMENT.y < 0.4, 'the upper area');
  const long = rec(); momentStamp(long.c, W, H, { text: 'You found a sparkling waterfall!', t: 1 });
  assert.ok(px(long.log.fonts.at(-1)) < px(mo.log.fonts.at(-1)), "a long line is smaller");
  assert.ok(px(long.log.fonts.at(-1)) * 0.55 * 32 <= W * MOMENT.maxW * 1.02, "and fits");
});

test('the shell asks the same for every game: a new moment sounds the warning once, the stamp lands after a short lead, and it is gone in about two seconds', () => {
  const warned = []; const run = new MomentRun({ warn: () => warned.push(run.cur.text) });
  const m = { text: 'Whoosh! A gust!', t: 0 };
  run.step(0.02, m);
  assert.deepEqual(warned, ['Whoosh! A gust!'], 'the warning plays as it begins');
  assert.equal(run.look(), null, 'the stamp has not landed yet: the warning comes just before it');
  for (let t = 0; t < MOMENT.lead + 0.02; t += 0.02){ m.t += 0.02; run.step(0.02, m); }
  assert.ok(run.look() && run.look().text === 'Whoosh! A gust!', 'then it lands');
  for (let t = 0; t < 5; t += 0.02){ m.t += 0.02; run.step(0.02, m); }
  assert.equal(run.cur, null, 'short-lived');
  assert.equal(warned.length, 1, 'the game keeps sending it, the shell stamps it once');
  assert.ok(momentLife(true) > 1.5 && momentLife(true) < 2.6, 'about two seconds: ' + momentLife(true));
  /* the same words again later (t starts over) are a new moment; other words too */
  run.step(0.02, { text: 'Whoosh! A gust!', t: 0 }); assert.equal(warned.length, 2);
  run.step(0.02, { text: 'Get ready to jump!', t: 0 }); assert.equal(warned.length, 3);
  /* nothing asked, nothing drawn */
  const r2 = new MomentRun({ warn: () => warned.push('x') }); r2.step(0.5, null); assert.equal(r2.look(), null); assert.equal(warned.length, 3);
});

test('a moment that something already says or sounds (Cubo\'s recorded FREEZE!, a fanfare) has no warning sound and lands at once', () => {
  const warned = []; const run = new MomentRun({ warn: () => warned.push(1) });
  run.step(0.02, { text: 'Freeze!', t: 0, warn: false });
  assert.equal(warned.length, 0);
  assert.ok(run.look(), 'the stamp is there at once, with the voice');
  assert.equal(cleanMoment({ text: '  Freeze!  ', warn: false }).warn, false);
  assert.equal(cleanMoment({ text: '' }), null); assert.equal(cleanMoment(null), null); assert.equal(cleanMoment({ text: 'x'.repeat(100) }).text.length, 40);
});

test('the shell draws moments over the HUD, never over "Finished!", resets them each round, and stops them while paused', () => {
  assert.match(main, /new MomentRun\(\{ warn: \(\) => sfx\.momentWarn\?\.\(\) \}\)/);
  assert.match(main, /moments\.step\(paused \|\| padWait \|\| backIn \? 0 : dt, spec\.moment\); moments\.draw\(c, W, H\)/);
  assert.match(main, /roundEnd && roundEnd\.holding\)\{ moments\.reset\(\); finishedStamp/);
  assert.match(main, /moveCard\.reset\(\); moments\.reset\(\)/);
  assert.match(main, /drawHUD\(dt\);/);
  /* the warning sound is synthesised, short, in the family of the ticks and the Ready, Set beeps (no file, no computer voice) */
  const body = sound.slice(sound.indexOf('  momentWarn(){'), sound.indexOf('  goHorn(){'));
  assert.ok((body.match(/blip\(/g) || []).length >= 2, 'a short rising pair of notes');
  assert.match(body, /type: 'triangle'/); assert.doesNotMatch(body, /speechSynthesis|new Audio|\.ogg|\.mp3/);
});

/* ---- every live game: what is a big moment, what stays a hint ---- */
function playRound(game, n = 2){
  pose.mouse.active = false;
  pose.players.forEach((p, i) => { p.present = i < n; p.lm = null; p.centre = { x: 0.3 + i * 0.4, y: 0.5 }; p.scale = 0.3; p.hands.left = { x: 0.1, y: 0.2, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.9, y: 0.2, vx: 0, vy: 0, speed: 0 }; });
  const g = game.create(n), moments = [], hints = []; let lm = null, lh = null;
  while (g.t < game.secs - DT){
    g.step(DT, W, H);
    const h = g.hud();
    if (h.moment && h.moment !== lm){ lm = h.moment; moments.push({ text: h.moment.text, warn: h.moment.warn !== false, at: +g.t.toFixed(1) }); }
    if (h.words && h.words.text && h.words.text !== lh){ lh = h.words.text; hints.push(h.words.text); }
  }
  return { moments, hints };
}

test('Rocket Race: FREEZE! is a big moment, voiced by Cubo (no warning sound), "Off to the moon!" too (with the warning); the spurts\' words stay hints', () => {
  const { moments, hints } = playRound(rocketRace);
  const freezes = moments.filter(m => m.text === 'Freeze!');
  assert.equal(freezes.length, FREEZES.length, 'one for each freeze');
  assert.ok(freezes.every(m => m.warn === false), 'Cubo says it, so no extra warning sound clashes with the recording (0085)');
  assert.ok(freezes.every((m, i) => Math.abs(m.at - FREEZES[i].t0) < 0.2), 'at the second the voice starts');
  const moon = moments.find(m => m.text === 'Off to the moon!'); assert.ok(moon && moon.warn === true && Math.abs(moon.at - FINALE) < 0.2);
  assert.ok(moments.some(m => /lands on the moon!$/.test(m.text) && m.warn === false), 'the landing has its own fanfare');
  assert.ok(!hints.includes('Freeze!') && !hints.includes('Off to the moon!'), 'not in the small bubble as well');
  assert.deepEqual(hints.slice(0, 4), ['Wave your arms!', 'Run on the spot!', 'Jump, jump, jump!', 'Wiggle everything!']);
});

test('Leaf Pile: "Get ready to jump!", and JUMP IN! are big moments; the golden leaf, the gust, the leaf shower (owner, 2026-12-07) and the squirrel (2026-12-08) have no words; "Sweep to the pile!" stays a hint', () => {
  const { moments, hints } = playRound(leafPile);
  const texts = moments.map(m => m.text);
  for (const t of ['Get ready to jump!', 'JUMP IN!']) assert.ok(texts.includes(t), t + ' in ' + texts.join(' | '));
  for (const t of [...texts, ...hints]) assert.ok(!/golden|gust|wind|shower|squirrel/i.test(t), 'no words for the golden leaf, the gust, the leaf shower or the squirrel: ' + t);
  assert.equal(moments.find(m => m.text === 'Get ready to jump!').warn, true);
  assert.equal(moments.find(m => m.text === 'JUMP IN!').warn, false, 'Cubo has just said JUMP and the fanfare plays');
  assert.equal(hints[0], 'Sweep to the pile!');
  assert.ok(!hints.includes('Get ready to jump!'), 'moments are not also hints');
});

test('Keep It Up: no caption before the giant ball or the rain (owner, 2026-12-08); "Keep it up!" and the cheers stay hints', () => {
  const { moments, hints } = playRound(keepItUp);
  const texts = moments.map(m => m.text);
  assert.ok(!texts.includes('Here comes a big one!') && !texts.includes("It's raining balls!"), texts.join(' | '));
  assert.ok(!hints.includes('Here comes a big one!') && !hints.includes("It's raining balls!"));
  assert.equal(hints[0], 'Keep it up!');
});

test('Sky Painter: "Everything clears!" and "Look what we uncovered!" are big moments; what to do and what the picture is stay hints', () => {
  const { moments, hints } = playRound(skyPainter);
  const texts = moments.map(m => m.text);
  assert.ok(texts.includes('Everything clears!') && texts.includes('Look what we uncovered!'), texts.join(' | '));
  assert.ok(hints.length >= 1 && !hints.includes('Everything clears!'));
});

test('Pterry Flight: finding a wonder is a big moment (hooray and a chime come with it); the flying hints stay hints. Pop Party has no big moments: its surprises are shown, not said', () => {
  pose.players.forEach((p, i) => { p.present = i < 2; p.lm = null; });
  const g = pteroFlight.create(2); g.step(DT, W, H);
  g.wonders = [{ x: g.x, z: g.z, w: { text: 'a smoking volcano', size: 4.2, emoji: 'volcano' }, got: false }];
  g.alt = 0; g.step(DT, W, H);
  assert.equal(g.hud().moment.text, 'A smoking volcano!', 'just the find ("You found ..." slid off the screen, the playtest 2026-12-16)'); assert.equal(g.hud().moment.warn, false);
  assert.ok(!/smoking volcano/.test(g.hud().words.text), 'not in the bubble too');
  const pp = playRound(popParty, 2);
  assert.deepEqual(pp.moments, []); assert.deepEqual(pp.hints, ['Pop the balloons!']);
});

test('a game says its moments through a MomentSlot: one at a time, the newest replaces the one up, and it stops being sent after a few seconds', () => {
  const s = new MomentSlot();
  assert.equal(s.spec, null);
  s.say('Freeze!', { warn: false }); assert.deepEqual({ ...s.spec }, { text: 'Freeze!', t: 0, warn: false });
  s.step(1); s.say('Go!'); assert.equal(s.spec.text, 'Go!'); assert.equal(s.spec.t, 0);
  s.step(MOMENT.keep + 0.1); assert.equal(s.spec, null);
});

test('no words in play unless a game asks for them (0210): hints and big moments are left out, everything else on the HUD stays', () => {
  const spec = { score: [1], words: { text: 'Pop!' }, moment: { text: 'Freeze!', t: 0 } };
  assert.deepEqual(quietHud(spec), { score: [1], words: null, moment: null });
  assert.deepEqual(quietHud(spec, ['hints']), { ...spec, moment: null });
  assert.deepEqual(quietHud(spec, ['hints', 'moments']), spec);
  assert.match(main, /quietHud\(inst\.hud\(\), game\.says\)/);
});
