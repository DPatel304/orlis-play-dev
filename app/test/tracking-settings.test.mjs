import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { trackingSwitchOn, setTrackingSwitch } from '../src/services/testing.js';
import { pose } from '../src/tracking/pose.js';

const src = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('Settings > Testing has the tracking switches, for the owner, in this order, with a plain name and one hint each', () => {
  const menu = src('../src/ui/profiles/settings.js');
  const owner = menu.slice(menu.indexOf('account.isOwner'), menu.indexOf('s.appendChild(card);'));
  const rows = [['zoom', 'Look closer at small players'], ['bands', 'Track colored wristbands'], ['hands', 'Exact hands'],
    ['camera', 'Sharper camera'], ['twocam', 'Two cameras'], ['record', 'Record tracking (points only)'], ['info', 'Show tracking details']];
  /* (settled, with no row: the owner 2026-12-16; Two cameras is back, 2026-12-17, with Place camera 2) */
  assert.match(owner, /Place camera 2/);
  for (const key of ['appearance', 'apart', 'steady', 'calm', 'screenlight', 'light', 'placement']) assert.ok(!owner.includes(`['${key}', '`), key + ' has no row');
  let at = -1;
  for (const [key, name] of rows){
    const i = owner.indexOf(`'${key}', '${name}', '`);
    assert.ok(i > at, name + ' is a row in the owner-only part, after the one before it');
    at = i;
  }
  assert.match(owner, /Save recording/);
  assert.match(owner, /\[false, 'Off'\], \[true, 'On'\]/);
  assert.match(owner, /hint = tip;[\s\S]*row\(name, seg(, \.\.\.more)?\)/, 'a one-line hint under each name, as the other rows');
});

test('the switches are off by default, kept like the other Testing switches, and read by the tracker; the settled ones are on (or off) whatever is stored', () => {
  for (const k of ['zoom', 'info', 'record', 'camera', 'bands', 'hands']) assert.equal(trackingSwitchOn(k), false);
  /* the easy wins, on for everyone; the tips, off (the owner, 2026-12-16) */
  for (const k of ['appearance', 'apart', 'steady', 'calm', 'screenlight']){ setTrackingSwitch(k, false); assert.equal(trackingSwitchOn(k), true, k + ' is always on'); }
  for (const k of ['light', 'placement']){ setTrackingSwitch(k, true); assert.equal(trackingSwitchOn(k), false, k + ' is always off'); }
  setTrackingSwitch('zoom', true);
  assert.equal(pose.zoomOn(), true); assert.equal(pose.appearanceOn(), true); assert.equal(pose.infoOn(), false);
  assert.equal(localStorage.getItem('orlis_zoomin'), '1');
  setTrackingSwitch('zoom', false);
  assert.equal(pose.zoomOn(), false);
});

test('the tracking details are drawn only for the owner with the switch on, and the readout is small', () => {
  const main = src('../src/main.js');
  assert.match(main, /function drawTrackInfo\(\)\{\s*if \(!account\.isOwner \|\| !pose\.infoOn\(\)\) return;/);
  assert.match(main, /drawPerf\(dt\);\s*drawTrackInfo\(\);/);
  const info = pose.trackInfo();
  assert.deepEqual(Object.keys(info).sort(), ['apart', 'bandMs', 'bands', 'calm', 'camera', 'clothes', 'cropMs', 'handMs', 'hands', 'light', 'record', 'rows', 'steady', 'zoom']);
  assert.equal(info.record, null); assert.equal(info.camera, null); assert.equal(info.light, null);
  assert.equal(info.zoom, 'off'); assert.equal(info.bands, 'off'); assert.equal(info.hands, 'off');
});

test('the camera picture is only read inside the tracker, and the switches change nothing when off', () => {
  const p = src('../src/tracking/pose.js');
  assert.match(p, /this\.zoomOn\(\)\)\{\s*try \{ const z = this\._zoom/);
  assert.match(p, /this\.appearanceOn\(\) \? \(\) => this\._grab\(\) : undefined/);
  assert.match(p, /if \(this\.handsOn\(\)\)\{\s*try \{ ms \+= this\._hands/);
  assert.match(p, /\n  palms: false,/); assert.match(p, /handsOn\(\)\{ return this\.palms \|\| switchOn\('hands'\); \}/);      /* (on for a game that follows the palms, 0277; main.js sets it for that game alone) */
  assert.match(src('../src/main.js'), /pose\.palms = !!\(game && game\.palms\)/);
  assert.match(p, /if \(bandSrc && switchOn\('bands'\)\)\{\s*try \{ ev = this\._bandsLook/);
});
