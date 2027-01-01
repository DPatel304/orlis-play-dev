/* Decisions 0110 and 0111: Pop Party has no purple balloons (purple is a player colour since 0108), and since 0111 no balloon is in a touch or a player colour at all: every balloon (normal, parade,
   giant, rainbow, library) is one of the four object colours (thing.*, each 40 delta E or more from all five player colours: thing-colours.test.mjs). Ninja Course (a whole-body game, nothing is touched) draws no hand orbs.
   The balloon animals and the Create balloon prop follow the same rule (0111 item 4): each animal is one object colour by palette name, and every BALLOON_COLORS entry is one of the four; none is a player colour
   (checked at the 40 delta E bar of 0069, the Lab method of thing-colours.test.mjs). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { PALETTE } = await import('../src/games/assets/palette.js');
const PP = await import('../src/games/pop-party/game.js');
const BL = await import('../src/games/balloon-look.js');
const { ANIMALS, animalCol } = await import('../src/games/pop-party-animals.js');
const { GAMES, LABS } = await import('../src/games/index.js');
const { fxState } = await import('../src/games/common.js');
const { Avatars } = await import('../src/toolbox/avatars.js');
const { pose } = await import('../src/tracking/pose.js');
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const labOf = ([R, G, B]) => { const [r, g, b] = [R, G, B].map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const hexRgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function hslRgb(h, s, l){ s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map(v => v * 255); }
const toRgb = (c) => { if (c[0] === '#') return hexRgb(c); const m = /hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)/.exec(c); assert.ok(m, 'colour ' + c); return hslRgb(+m[1], +m[2], +m[3]); };
const dE = (a, b) => { const p = labOf(toRgb(a)), q = labOf(toRgb(b)); return Math.hypot(...p.map((v, i) => v - q[i])); };
const PURPLE = PALETTE.fav.purple, MIN_DE = 40;

/* the colours every kind of balloon can have, as palette names: a normal balloon (every colour, every pattern's cap), the parade, the giant, the rainbow's bands, the library balloon */
function balloonColours(){
  const names = new Set();
  for (let i = 0; i < 4 * 7 * 3; i++) for (const n of BL.lookColours(BL.lookFor(i))) names.add(n);
  for (let i = 0; i < 400; i++) for (const n of BL.lookColours(BL.randomLook())) names.add(n);
  for (const l of PP.PARADE_LOOKS) for (const n of BL.lookColours(l)) names.add(n);
  for (const n of BL.OBJECT) names.add(n);
  const inst = PP.default.create(1);
  for (const n of BL.lookColours(inst._giant().look)) names.add(n);
  return [...names];
}

test('no Pop Party balloon (normal, parade, giant, rainbow, library) is in a touch colour or a player colour: every colour is a thing colour, at least 40 delta E from fav.purple', () => {
  const names = balloonColours();
  assert.ok(names.length >= 4);
  for (const n of names){
    const [g, k] = n.split('.');
    assert.equal(g, 'thing', n + ' is a thing (object) colour');
    assert.ok(PALETTE.thing[k], n);
    const d = dE(PALETTE.thing[k], PURPLE);
    assert.ok(d >= MIN_DE, `${n} is only ${d.toFixed(1)} from fav.purple ${PURPLE}`);
  }
  assert.deepEqual(BL.OBJECT, ['thing.orange', 'thing.teal', 'thing.cocoa', 'thing.scarlet']);
  assert.ok(!('HUES' in PP) && !('noPurple' in PP) && !('balloonCol' in PP), 'the hue-wheel balloons are gone (0111)');
  /* the rainbow balloon's bands are the balloons' three colours, as hard bands (nothing in between); no cocoa (0203) */
  assert.deepEqual(BL.objectColours(), ['orange', 'teal', 'scarlet'].map(n => PALETTE.thing[n]));
});

test('the parade is the three colours in turn with a pattern each, and the library balloon has no touch colour', () => {
  assert.equal(PP.PARADE_LOOKS.length, PP.PARADE_N);
  PP.PARADE_LOOKS.forEach((l, i) => { if (i) assert.notDeepEqual(l, PP.PARADE_LOOKS[i - 1], 'neighbours differ'); assert.ok(l.c >= 0 && l.c < 4); });
  assert.ok(new Set(PP.PARADE_LOOKS.map(l => l.c)).size === 3, 'all three colours are in the parade');
  assert.ok(!/touch\.grape/.test(read('../src/games/play/examples.js')), 'the Play balloon example has no grape');
});

test('every balloon a round makes has a look of the object colours, and the asset library draws its balloon in them too', () => {
  const inst = PP.default.create(1);
  const seen = new Set();
  for (let i = 0; i < 2000; i++){ const b = inst._make(); assert.ok(b.look && !('hue' in b), 'a balloon has a look, not a hue'); for (const n of BL.lookColours(b.look)) seen.add(n); }
  assert.deepEqual([...seen].sort(), ['thing.orange', 'thing.scarlet', 'thing.teal'], 'and never cocoa (0203)');
  const src = read('../tools/asset-catalogue.js');
  assert.match(src, /THING_COLOURS = \['orange', 'teal', 'cocoa', 'scarlet'\]/);
  assert.ok(!/touch\.(?:cherry|tangerine|sunflower|mint|lagoon|skyBlue|bubblegum|grape)/.test(src.slice(src.indexOf("add('balloon'"), src.indexOf("add('balloon'") + 600)), 'the library balloon is not drawn in a touch colour');
});

function fakeCanvas(log = []){
  const grad = () => ({ addColorStop(){} });
  return new Proxy({}, { get(t, k){ if (k in t) return t[k]; if (k === 'measureText') return () => ({ width: 60 }); if (k === 'createLinearGradient' || k === 'createRadialGradient') return grad; return (...a) => { log.push([k, a]); }; },
    set(t, k, v){ t[k] = v; return true; } });
}

test('with fxState.noHands the avatars draw no hand orbs, and without it they do', () => {
  pose.mouse.active = false;
  const p = pose.players[0]; p.present = true; p.lm = null;
  p.hands.left = { x: 0.3, y: 0.5, vx: 0, vy: 0, speed: 0 }; p.hands.right = { x: 0.6, y: 0.5, vx: 0, vy: 0, speed: 0 };
  const av = new Avatars(); av.step(1 / 60, 1);
  const count = () => { const log = []; av.drawMitts(fakeCanvas(log), 1920, 1080, 1); return log.length; };
  try {
    fxState.noHands = false;
    assert.ok(count() > 0, 'orbs are drawn for a game without the flag');
    fxState.noHands = true;
    assert.equal(count(), 0, 'no orbs for a game with it');
  } finally { fxState.noHands = false; }
});

test('only the whole-body games where nothing is touched (Ninja Course, Big Swing, Cosmic Cubo, Choo Choo Crew, Apple Catch, Pip\'s Way Home, Tumble Town, Snowman Rescue, Dance Like Cubo, the board game, Sandcastle Guard, Tiny Dash (0234), Garden Grow (0244), Robot Rope, Puff Up, Ice Hop, Goalie Rush, Telephone Dance, Museum Heist on Skates, Two-Headed Cubo, Basketball Shootout, Bowling Bash, Cubo Kart, Big Sticky, Cubo Putt, Puffy Bump, and Pterry Flight (0104): 0110 and the new-game rule 7) say noHands; the shell reads the flag each frame while the game is played', () => {
  const flagged = [...GAMES, ...LABS].filter(g => g.noHands).map(g => g.id);
  assert.deepEqual(flagged.sort(), ['apple-catch', 'basketball-shootout', 'big-sticky', 'big-swing', 'boo-who', 'bowling-bash', 'crowd-cubo', 'crumb-clash', 'crumbs', 'cubo-board', 'cubo-boxing', 'cubo-putt', 'garden-grow', 'goalie-rush', 'ice-hop', 'mirror-me', 'move-train', 'museum-heist', 'ninja-course', 'paint-plane', 'pips-way-home', 'ptero-flight', 'puff-up', 'puffy-bump', 'racket-rally', 'robot-rope', 'sandcastle-guard', 'snowman-rescue', 'telephone-dance', 'tiny-dash', 'tumble-town', 'turbo-cubo', 'turbo-cubo-painted', 'two-headed-cubo', 'two-headed-cubo-painted']);
  assert.match(read('../src/main.js'), /fxState\.noHands = !!\(game && game\.noHands && mode === 'play'\)/);
  const cursorLine = read('../src/main.js').match(/cursor\.draw\(oc, W, H\)/g);
  assert.equal(cursorLine.length, 1, 'the shell cursor (pause card, menus) is still drawn by the one existing line');
});

test('every balloon animal is one object colour by name (no hue, no raw code, no player colour), and so is every Create balloon prop colour', async () => {
  const { PLAYER_FAVS } = await import('../src/tracking/pose-shared.js');
  const { BALLOON_COLORS, BALLOON_COLOUR_NAMES } = await import('../src/games/assets/props.js');
  const players = PLAYER_FAVS.map(k => PALETTE.fav[k]), seen = [];
  for (const [k, def] of Object.entries(ANIMALS)){
    assert.ok(!('hues' in def) && def.colours.length >= 1, k + ' has colours, not hues');
    for (const n of def.colours){
      assert.ok(BL.OBJECT.includes(n), `${k}: ${n} is one of the four object colours`);
      const an = { kind: k, colour: n };
      for (const [what, col] of [['body', animalCol(an, false)], ['far', animalCol(an, true)], ['ear', animalCol(an, false, 'light')]]) seen.push([`${k} ${n} ${what}`, col]);
    }
  }
  for (const [what, col] of seen) for (const pc of players) assert.ok(dE(col, pc) >= 25, `${what} ${col} is only ${dE(col, pc).toFixed(1)} from a player colour ${pc}`);
  for (const [k, def] of Object.entries(ANIMALS)) for (const n of def.colours) for (const pc of players) assert.ok(dE(PALETTE.thing[n.slice(6)], pc) >= MIN_DE, `${k} ${n} is too near a player colour`);
  /* a walking animal is given one of its own colours (never a hue) */
  const inst = PP.default.create(1);
  for (const kind of Object.keys(ANIMALS)){ inst.animal = null; inst._animal(kind); assert.ok(ANIMALS[kind].colours.includes(inst.animal.colour), kind); assert.ok(!('hue' in inst.animal)); }
  /* the Create balloon prop */
  assert.deepEqual(BALLOON_COLOUR_NAMES, BL.OBJECT, 'the four object colours, in the same order');
  assert.equal(BALLOON_COLORS.length, 4);
  BALLOON_COLOUR_NAMES.forEach((n, i) => { assert.equal(BALLOON_COLORS[i], PALETTE.thing[n.slice(6)]); for (const pc of players) assert.ok(dE(BALLOON_COLORS[i], pc) >= MIN_DE, `${n} is too near a player colour`); });
  /* an older saved game that names a touch colour for its balloons still validates (colours are looked up by name, never by index) */
  const { validate } = await import('../src/games/play/validate.js');
  const { POP } = await import('../src/games/play/examples.js');
  const old = { ...POP, things: [{ ...POP.things[0], color: ['touch.cherry', 'touch.mint'] }] };
  const { playEnv } = await import('../src/games/play/env.js');
  assert.deepEqual(validate(old, playEnv()), []);
});
