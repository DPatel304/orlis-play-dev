/* Decision 0110: Pop Party has no purple balloons (purple is a player colour since 0108), and Ninja Course (a whole-body game, nothing is touched) draws no hand orbs.
   The balloon colours are checked against fav.purple at the 40 delta E bar of 0069 (the Lab method of thing-colours.test.mjs). Pop Party's other balloon colours stay as they
   are (0110, 0078: they change when Pop Party is rebuilt), so they are NOT checked against the other four player colours here: cherry, sunflower, mint, skyBlue and bubblegum
   are near pink, yellow, green, blue and pink (reported to the owner). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { PALETTE } = await import('../src/games/assets/palette.js');
const PP = await import('../src/games/pop-party.js');
const { ANIMALS, animalCol } = await import('../src/games/pop-party-animals.js');
const { BALLOON_COLORS } = await import('../src/games/assets/props.js');
const { GAMES, LABS } = await import('../src/games/index.js');
const { fxState } = await import('../src/games/common.js');
const { Avatars } = await import('../src/ui/avatars.js');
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

test('Pop Party has no balloon colour within ' + MIN_DE + ' delta E of fav.purple: every hue a balloon, a parade balloon, a balloon animal, a rainbow balloon or its flower can have', () => {
  assert.ok(!PP.HUES.includes(270), 'grape (270) is not a balloon hue');
  const seen = [];
  for (const h of PP.HUES) seen.push(['balloon ' + h, PP.balloonCol(h)]);
  for (const h of PP.PARADE_HUES) seen.push(['parade ' + h, PP.balloonCol(h)]);
  for (const [k, def] of Object.entries(ANIMALS)) for (const h of def.hues){ seen.push([k + ' ' + h, animalCol({ hue: h }, false)]); seen.push([k + ' far ' + h, animalCol({ hue: h }, true)]); }
  for (let t = 0; t < 360; t += 3) seen.push(['rainbow ' + t, `hsl(${PP.noPurple(t)} 95% 60%)`]);
  for (const h of [...PP.HUES, ...PP.PARADE_HUES, ...Object.values(ANIMALS).flatMap(a => a.hues)]) seen.push(['flower ' + h, `hsl(${h} 85% 65%)`]);
  assert.ok(seen.length > 100);
  for (const [what, col] of seen){
    const d = dE(col, PURPLE);
    assert.ok(d >= MIN_DE, `${what} ${col} is only ${d.toFixed(1)} from fav.purple ${PURPLE}`);
  }
});

test('the parade runs red to blue (no violet tail) and the library balloon and the Play example balloon lose their grape too', () => {
  assert.equal(PP.PARADE_HUES.length, PP.PARADE_N);
  assert.equal(PP.PARADE_HUES[0], 0);
  assert.ok(Math.max(...PP.PARADE_HUES) <= 215);
  assert.ok(!BALLOON_COLORS.includes(PALETTE.touch.grape), 'the asset library balloon has no grape');
  assert.equal(BALLOON_COLORS.length, 6);
  assert.ok(!/touch\.grape/.test(read('../src/games/play/examples.js')), 'the Play balloon example has no grape');
  assert.ok(PP.PURPLE_BAND[0] >= 200 && PP.PURPLE_BAND[1] <= 330, 'the rainbow balloon skips the purple band only');
});

test('the other balloon colours are unchanged (cherry, tangerine, sunflower, mint, lagoon, skyBlue, bubblegum)', () => {
  assert.deepEqual(PP.HUES, [0, 28, 48, 135, 175, 215, 325]);
  const names = ['cherry', 'tangerine', 'sunflower', 'mint', 'lagoon', 'skyBlue', 'bubblegum'];
  PP.HUES.forEach((h, i) => assert.equal(PP.balloonCol(h), PALETTE.touch[names[i]]));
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

test('only Ninja Course says noHands; the shell reads the flag each frame while the game is played', () => {
  const flagged = [...GAMES, ...LABS].filter(g => g.noHands).map(g => g.id);
  assert.deepEqual(flagged, ['ninja-course']);
  assert.match(read('../src/main.js'), /fxState\.noHands = !!\(game && game\.noHands && mode === 'play'\)/);
  const cursorLine = read('../src/main.js').match(/cursor\.draw\(oc, W, H\)/g);
  assert.equal(cursorLine.length, 1, 'the shell cursor (pause card, menus) is still drawn by the one existing line');
});
