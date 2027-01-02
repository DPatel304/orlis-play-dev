/* Game controllers drive the menus (0101): the buttons by label, repeat, dead zone, hot-plug, and nothing but Start and Back during play. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGamepad, actionsOf, nintendoLayout, vendorOf, REPEAT_FIRST, REPEAT_EVERY } from '../src/toolbox/gamepad.js';

const XBOX = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)';
const MICRO = '8BitDo Micro (STANDARD GAMEPAD Vendor: 2dc8 Product: 9020)';
const PRO = 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)';
const MYSTERY = 'Mystery Pad 3000 (STANDARD GAMEPAD Vendor: 1234 Product: 5678)';

function pad(id, { down = [], axes = [0, 0, 0, 0], mapping = 'standard', index = 0 } = {}){
  const buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 }));
  return { id, index, mapping, connected: true, buttons, axes };
}
const names = (p) => [...actionsOf(p)].sort();

test('the vendor is read from Chrome and Firefox ids', () => {
  assert.equal(vendorOf(PRO), '057e');
  assert.equal(vendorOf('2dc8-9020-8BitDo Micro'), '2dc8');
  assert.equal(vendorOf(XBOX), '');
});

test('A and B go by the label: Xbox A is the bottom button, a Nintendo-layout A is the right one', () => {
  assert.equal(nintendoLayout(XBOX), false);
  assert.equal(nintendoLayout(MYSTERY), false, 'unknown: the standard mapping');
  assert.equal(nintendoLayout(''), false);
  assert.equal(nintendoLayout(MICRO), true);
  assert.equal(nintendoLayout(PRO), true);
  assert.equal(nintendoLayout('Joy-Con (L)'), true);
  /* Xbox: button 0 (bottom, "A") = OK, 1 (right, "B") = Back */
  assert.deepEqual(names(pad(XBOX, { down: [0] })), ['ok']);
  assert.deepEqual(names(pad(XBOX, { down: [1] })), ['back']);
  assert.deepEqual(names(pad(MYSTERY, { down: [0] })), ['ok']);
  assert.deepEqual(names(pad(MYSTERY, { down: [1] })), ['back']);
  /* 8BitDo Micro / Switch Pro: the right button is labelled A (1), the bottom one B (0) */
  for (const id of [MICRO, PRO]){
    assert.deepEqual(names(pad(id, { down: [1] })), ['ok'], id);
    assert.deepEqual(names(pad(id, { down: [0] })), ['back'], id);
  }
});

test('Start, Select, L, R and the D-pad (standard numbers)', () => {
  assert.deepEqual(names(pad(MICRO, { down: [9] })), ['start']);
  assert.deepEqual(names(pad(MICRO, { down: [8] })), ['select']);
  assert.deepEqual(names(pad(MICRO, { down: [4] })), ['l']);
  assert.deepEqual(names(pad(MICRO, { down: [5] })), ['r']);
  assert.deepEqual(names(pad(XBOX, { down: [12, 15] })), ['right', 'up']);
  assert.deepEqual(names(pad(XBOX, { down: [13] })), ['down']);
  assert.deepEqual(names(pad(XBOX, { down: [14] })), ['left']);
});

test('the left stick has a dead zone and the stronger way wins', () => {
  assert.deepEqual(names(pad(XBOX, { axes: [0.3, -0.4] })), [], 'inside the dead zone');
  assert.deepEqual(names(pad(XBOX, { axes: [0.9, 0.2] })), ['right']);
  assert.deepEqual(names(pad(XBOX, { axes: [-0.2, 0.8] })), ['down']);
  assert.deepEqual(names(pad(XBOX, { axes: [-0.7, -0.6] })), ['left']);
  assert.deepEqual(names(pad(XBOX, { axes: [0, -1] })), ['up']);
});

test('a raw (non-standard) Nintendo-style pad: its own numbers and its hat', () => {
  const id = '8BitDo Micro (Vendor: 2dc8 Product: 9020)';
  assert.deepEqual(names(pad(id, { mapping: '', down: [1], axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, -1] })), ['ok', 'up']);
  assert.deepEqual(names(pad(id, { mapping: '', down: [11], axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1.2857] })), ['start']);
});

/* a controller held by the test */
function rig({ allow = () => true } = {}){
  const sent = []; let pads = [];
  const gp = makeGamepad({ getPads: () => pads, send: (k) => sent.push(k), allow });
  return { gp, sent, set: (...p) => { pads = p; } };
}

test('a press is one key; a held direction repeats after 0.4 s, then every 0.12 s', () => {
  const r = rig();
  r.set(pad(XBOX)); r.gp.poll(0);
  r.set(pad(XBOX, { down: [15] })); r.gp.poll(1);
  assert.deepEqual(r.sent, ['ArrowRight']);
  r.gp.poll(1 + REPEAT_FIRST - 0.05); assert.equal(r.sent.length, 1, 'not yet');
  r.gp.poll(1 + REPEAT_FIRST + 0.01); assert.equal(r.sent.length, 2, 'the first repeat');
  r.gp.poll(1 + REPEAT_FIRST + REPEAT_EVERY - 0.02); assert.equal(r.sent.length, 2);
  r.gp.poll(1 + REPEAT_FIRST + REPEAT_EVERY + 0.02); assert.equal(r.sent.length, 3, 'then at the repeat rate');
  r.set(pad(XBOX)); r.gp.poll(3); r.set(pad(XBOX, { down: [15] })); r.gp.poll(3.1);
  assert.equal(r.sent.length, 4, 'let go and press again: a fresh press');
});

test('OK, Back and the others fire once and do not repeat when held', () => {
  const r = rig();
  r.set(pad(XBOX)); r.gp.poll(0);
  r.set(pad(XBOX, { down: [0, 9, 8, 4] })); r.gp.poll(1); r.gp.poll(2); r.gp.poll(3);
  assert.deepEqual([...r.sent].sort(), ['Enter', 'GamepadSelect', 'GamepadStart', 'PageUp']);
});

test('the press that wakes a controller is not an OK; hot-plug in and out just works', () => {
  const r = rig();
  r.set(pad(XBOX, { down: [0] })); r.gp.poll(0); r.gp.poll(0.1);
  assert.deepEqual(r.sent, [], 'held at connection: ignored');
  r.set(pad(XBOX)); r.gp.poll(0.2);
  r.set(pad(XBOX, { down: [0] })); r.gp.poll(0.3);
  assert.deepEqual(r.sent, ['Enter']);
  /* unplugged while held: nothing stuck, nothing thrown */
  r.set(); r.gp.poll(0.4); assert.deepEqual(r.gp.held(), []);
  /* a second pad plugged in mid-session */
  r.set(pad(XBOX, { index: 0 }), pad(MICRO, { index: 1 })); r.gp.poll(1);
  r.set(pad(XBOX, { index: 0 }), pad(MICRO, { index: 1, down: [1] })); r.gp.poll(1.1);
  assert.deepEqual(r.sent, ['Enter', 'Enter'], 'the Micro\'s A (right button) is OK');
  /* empty slots in getGamepads() are fine */
  r.set(null, undefined); r.gp.poll(2);
});

test('while a round is played only Start and Back pass; everything else is silent', () => {
  let playing = true;
  const r = rig({ allow: () => !playing });
  r.set(pad(MICRO)); r.gp.poll(0);
  r.set(pad(MICRO, { down: [1, 15, 4, 8] })); r.gp.poll(1); r.gp.poll(2);
  assert.deepEqual(r.sent, [], 'A, D-pad, L and Select do nothing in play');
  r.set(pad(MICRO, { down: [0] })); r.gp.poll(3);
  r.set(pad(MICRO, { down: [9] })); r.gp.poll(4);
  assert.deepEqual(r.sent, ['Escape', 'GamepadStart'], 'B (back, as the remote) and Start pass');
  playing = false;
  r.set(pad(MICRO)); r.gp.poll(5); r.set(pad(MICRO, { down: [1] })); r.gp.poll(6);
  assert.deepEqual(r.sent.at(-1), 'Enter', 'menus work again once the pause card is up');
});

test('the keys it sends are the remote\'s: A presses the lit button, B is Back, the D-pad moves; Start pauses in main.js', async () => {
  const { resetDom, FakeEl } = await import('./harness/browser.mjs');
  const { remote } = await import('../src/toolbox/remote.js');
  const { readFileSync } = await import('node:fs');
  const ui = resetDom(); const s = new FakeEl('div'); s.className = 'screen'; ui.appendChild(s);
  const mk = (x) => { const b = new FakeEl('button'); b.className = 'btn'; b.rect = { left: x, top: 100, width: 100, height: 80 }; b.clicks = 0; b.click = () => { b.clicks++; }; s.appendChild(b); return b; };
  const a = mk(0), b = mk(300);
  remote.cur = null; remote.mark(a);
  let backs = 0; remote.back = () => { backs++; };
  let pads = [pad(MICRO)];
  const gp = makeGamepad({ getPads: () => pads, send: (k) => remote.key({ key: k, preventDefault(){} }) });
  gp.poll(0);
  pads = [pad(MICRO, { down: [15] })]; gp.poll(1);
  assert.equal(remote.cur, b, 'the D-pad moved the highlight');
  pads = [pad(MICRO)]; gp.poll(1.5);
  pads = [pad(MICRO, { down: [1] })]; gp.poll(2);
  assert.equal(b.clicks, 1, 'the Micro\'s A (right button) pressed it');
  pads = [pad(MICRO)]; gp.poll(2.5);
  pads = [pad(MICRO, { down: [0] })]; gp.poll(3);
  assert.equal(backs, 1, 'the Micro\'s B (bottom button) went back');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /e\.key === 'GamepadStart' && mode === 'play'/, 'Start pauses a game');
  assert.match(main, /installGamepad\(\{ allow: \(\) => !\(mode === 'play' && !paused && !lost\) \|\| !!\(join && !join\.done\) \}\)/, 'and in play nothing else passes, but for "start now" while players join (0285)');
});

test('X (the left or the top face button) is the Menu key, which hearts the lit game (0320)', () => {
  for (const b of [2, 3]) assert.deepEqual(names(pad(XBOX, { down: [b] })), ['heart']);
  const sent = [], g = makeGamepad({ getPads: () => [now], send: (k) => sent.push(k) }); let now = pad(XBOX);
  g.poll(0); now = pad(XBOX, { down: [2] }); g.poll(0.1); g.poll(2);
  assert.deepEqual(sent, ['ContextMenu'], 'once, however long it is held');
});
