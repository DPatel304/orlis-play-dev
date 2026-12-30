import test from 'node:test';
import assert from 'node:assert/strict';
import { resetDom, FakeEl } from './harness/browser.mjs';
import { remote } from '../src/toolbox/remote.js';
import { boot, HOLD_T, BOOT_T, SETTLE_T } from '../src/ui/intro/intro.js';
import { songPlayer } from '../src/audio/songs.js';
import { STING } from '../src/audio/launch-sting.js';
import { TIMES } from '../src/ui/intro/signature.js';
import { readFileSync } from 'node:fs';
import { sfx } from '../src/audio/sound.js';

/* A button laid out at (x, y), w x h. */
function btn(parent, name, x, y, w = 200, h = 120, cls = 'btn'){
  const b = new FakeEl('button'); b.className = cls; b.name = name;
  b.rect = { left: x, top: y, width: w, height: h };
  b.clicks = 0; b.click = () => { b.clicks++; };
  parent.appendChild(b); return b;
}
function screen(ui, cls){ const s = new FakeEl('div'); s.className = 'screen ' + cls; ui.appendChild(s); return s; }
const press = (key) => remote.key({ key, preventDefault(){} });

/* The home screen's rows: three tiles, then one, then a row of five. */
function home(){
  const ui = resetDom(), s = screen(ui, 'tvhome');
  const r1 = [0, 1, 2].map(k => btn(s, 'a' + k, 80 + k * 340, 600));
  const r2 = [btn(s, 'b0', 80, 900)];
  const r3 = [0, 1, 2, 3, 4].map(k => btn(s, 'c' + k, 80 + k * 250, 1200));
  remote.cur = null;
  return { ui, s, r1, r2, r3 };
}

test('the remote moves to the next row down - never skipping one - then the nearest tile in it', () => {
  const { r1, r2, r3 } = home();
  remote.mark(r1[1]);
  press('ArrowDown');
  assert.equal(remote.cur, r2[0], 'the next row, even though a tile further down is straighter below');
  press('ArrowDown');
  assert.equal(remote.cur, r3[0]);
  press('ArrowRight'); press('ArrowRight');
  assert.equal(remote.cur, r3[2]);
  press('ArrowUp');
  assert.equal(remote.cur, r2[0]);
  press('ArrowUp');
  assert.equal(remote.cur, r1[0], 'the nearest tile in the row above');
});

test('left and right stay on the row, stopping at its end', () => {
  const { r1 } = home();
  remote.mark(r1[2]);
  press('ArrowRight');
  assert.equal(remote.cur, r1[2], 'nowhere further right on this row');
  press('ArrowLeft');
  assert.equal(remote.cur, r1[1]);
});

test('a screen hears which tile the remote moved to', () => {
  const { r1 } = home();
  let heard = null;
  r1[1].addEventListener('remotefocus', () => { heard = 'a1'; });
  remote.mark(r1[0]);
  press('ArrowRight');
  assert.equal(heard, 'a1');
});

test('OK presses the highlighted button; an open window comes first', () => {
  const { ui, r1 } = home();
  remote.mark(r1[0]);
  press('Enter');
  assert.equal(r1[0].clicks, 1);
  const win = screen(ui, 'dim');
  const a = btn(win, 'quieter', 600, 400), b = btn(win, 'louder', 900, 400);
  press('ArrowRight');
  assert.ok(remote.cur === a || remote.cur === b, 'moving inside the window, not the screen behind');
  press('Enter');
  assert.equal(r1[0].clicks, 1, 'the screen behind is left alone');
});

test('Back closes an open window; with none, it goes back (pauses a game, leaves the scores)', () => {
  const { ui } = home();
  const win = screen(ui, 'dim');
  const close = btn(win, 'close', 700, 800, 200, 100, 'btn close');
  let backs = 0; remote.back = () => backs++;
  press('Escape');
  assert.equal(close.clicks, 1);
  assert.equal(backs, 0);
  win.remove();
  press('BrowserBack');
  assert.equal(backs, 1);
});

test('Back closes a small card (Create\'s, Family\'s) as a tap outside it does, and goes no further', () => {
  const { ui } = home();
  const card = screen(ui, 'dim fpopwrap');
  btn(card, 'ok', 700, 800, 200, 100, 'btn go');
  let shut = 0; card.addEventListener('pointerdown', (e) => { if (e.target === card) shut++; });
  let backs = 0; remote.back = () => backs++;
  press('Backspace');
  assert.equal(shut, 1, 'the card closed');
  assert.equal(backs, 0, 'and the page behind stays');
});

/* (0089 replaced the old boot test: the power-on intro is the launch sequence - its scene, its clock, its sting - and no longer books the old warm chord) */
test('the power-on intro is the launch signature: the launch scene and clock, the launch sting once, not the old chord; it hands over without waiting for the camera', () => {
  resetDom();
  let chimed = 0; const shots = [], real = { shot: songPlayer.shot, prep: songPlayer.prepareShot };
  sfx.boot = () => { chimed++; }; songPlayer.shot = (id) => { shots.push(id); return true; }; songPlayer.prepareShot = () => {};
  try {
    const show = boot();
    const land = TIMES.lead;
    for (let k = 0; k < (land - 0.3) * 60; k++) show.tick(1 / 60);
    assert.deepEqual(shots, [], 'the sting waits for the strike');
    for (let k = 0; k < 0.4 * 60; k++) show.tick(1 / 60);
    assert.deepEqual(shots, [STING], 'the launch sting, once, as the cubes land');
    for (let k = 0; k < (HOLD_T - 0.1) * 60; k++) show.tick(1 / 60);
    assert.deepEqual(shots, [STING], 'only once');
    assert.equal(chimed, 0, 'the old chord is not played');
    show.camReady = false;
    for (let k = 0; k < 10 * 60; k++) show.tick(1 / 60);
    assert.ok(!show.done && Math.abs(show.t - (land + HOLD_T)) < 1e-6, 'it can still hold on the logo, if asked to');
    show.camReady = true;
    for (let k = 0; k < (BOOT_T - HOLD_T + 0.1) * 60; k++) show.tick(1 / 60);
    assert.ok(show.done);
    show.leave();
    assert.equal(boot().camReady, true, 'nothing to wait for now: the camera starts with a game');
    /* the same code as the launch, not a copy */
    const src = readFileSync(new URL('../src/ui/intro/intro.js', import.meta.url), 'utf8');
    assert.match(src, /launchScene\(\)/); assert.match(src, /new Signature\(/); assert.ok(!/sfx\./.test(src), 'no sound of its own');
  } finally { delete sfx.boot; songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; }
});

test('the power-on intro: a click skips to the end (and a skip before the strike is silent); signing in next stops earlier, on the logo', () => {
  resetDom();
  const shots = [], real = { shot: songPlayer.shot, prep: songPlayer.prepareShot };
  songPlayer.shot = (id) => { shots.push(id); return true; }; songPlayer.prepareShot = () => {};
  const heard = {}, was = globalThis.addEventListener; globalThis.addEventListener = (t, f) => { heard[t] = f; };
  try {
    const show = boot();
    for (let k = 0; k < 10; k++) show.tick(1 / 60);
    heard.pointerdown();
    show.tick(1 / 60);
    assert.ok(show.done || show.sig.T >= HOLD_T - 1e-9, 'the click took it to the end of the sequence');
    for (let k = 0; k < 60; k++) show.tick(1 / 60);
    assert.ok(show.done);
    assert.deepEqual(shots, [], 'skipped before the strike: no sound');
    show.leave();
    const s2 = boot({ settle: true });
    for (let k = 0; k < (TIMES.lead + SETTLE_T + 0.2) * 60; k++) s2.tick(1 / 60);
    assert.ok(s2.done && s2.sig.T < BOOT_T, 'settled for signing in, earlier than the hand-over to Home');
    s2.leave();
  } finally { globalThis.addEventListener = was; songPlayer.shot = real.shot; songPlayer.prepareShot = real.prep; }
});

/* Settings' Volume: a slider the remote can reach, and move with Left and Right in steps */
function volumeRow(){
  const ui = resetDom(), s = screen(ui, 'dim setscreen');
  const mute = btn(s, 'mute', 100, 300, 120, 60);
  const sl = new FakeEl('input'); sl.type = 'range'; sl.min = 0; sl.max = 1; sl.step = 0.05; sl.value = 0.5; sl.className = 'setslider';
  sl.rect = { left: 300, top: 300, width: 600, height: 60 }; sl.focus = () => {}; sl.blur = () => {};
  s.appendChild(sl);
  const other = btn(s, 'display', 100, 500, 300, 120);
  const heard = []; sl.addEventListener('input', () => heard.push(+sl.value));
  remote.cur = null;
  return { sl, mute, other, heard, s };
}
test('the remote reaches the Volume slider and Left and Right move it in steps, telling the page each time', () => {
  const { sl, mute, heard } = volumeRow();
  remote.mark(mute);
  press('ArrowRight');
  assert.equal(remote.cur, sl, 'Right from Mute lands on the slider');
  press('ArrowRight'); press('ArrowRight');
  assert.equal(+sl.value, 0.7);
  press('ArrowLeft');
  assert.equal(+sl.value, 0.6);
  assert.deepEqual(heard, [0.6, 0.7, 0.6], 'one input event per step');
  assert.equal(remote.cur, sl, 'it keeps the highlight while it is moved');
});
test('Down reaches the Volume slider as a stop of its own: the button above, Mute, the slider, then the next row; Up goes back the same way', () => {
  const { sl, mute, other, s } = volumeRow();
  const home = btn(s, 'home', 100, 100, 300, 80);
  remote.mark(home);
  press('ArrowDown'); assert.equal(remote.cur, mute, 'Home, then Mute');
  press('ArrowDown'); assert.equal(remote.cur, sl, 'the slider is not skipped');
  press('ArrowDown'); assert.equal(remote.cur, other, 'then the next row');
  press('ArrowUp'); assert.equal(remote.cur, sl, 'Up lands on the slider again');
  press('ArrowUp'); assert.equal(remote.cur, mute);
  press('ArrowUp'); assert.equal(remote.cur, home);
});
test('a slider stops at its ends, and Left at the bottom moves on to the button beside it; Up and Down leave it', () => {
  const { sl, mute, other } = volumeRow();
  remote.mark(sl);
  for (let i = 0; i < 12; i++) press('ArrowRight');
  assert.equal(+sl.value, 1);
  assert.equal(remote.cur, sl, 'nothing further right');
  for (let i = 0; i < 12; i++) press('ArrowLeft');
  assert.equal(+sl.value, 0);
  assert.equal(remote.cur, mute, 'Left past the bottom goes on to Mute');
  remote.mark(sl);
  press('ArrowDown');
  assert.equal(remote.cur, other);
});
