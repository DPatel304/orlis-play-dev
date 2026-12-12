import test from 'node:test';
import assert from 'node:assert/strict';
import { startTheme, themePieces, THEME_KIT, VIEWS, THEMES } from '../src/kit2d/index.js';
import { color } from '../src/games/assets/palette.js';
import { THEMES_3D } from '../src/kit3d/theme-starter-3d.js';

test('every theme starts side-on, with its palette names and pieces', () => {
  for (const name of Object.keys(THEMES)){
    const bg = startTheme(name, 'side');
    assert.equal(bg.view, 'side');
    for (const v of Object.values(bg.palette)) assert.match(color(v), /^#/, name + ': ' + v + ' is a palette name');
    assert.ok(bg.pieces.length > 0, name + ' has pieces');
    for (const k of ['draw', 'stamp', 'groundY', 'ready']) assert.equal(typeof bg[k], 'function');
  }
});

test('themePieces lists every theme by view; top-down and 3D only where the theme has them', () => {
  const all = themePieces();
  assert.deepEqual(Object.keys(all).sort(), Object.keys(THEMES).sort());
  assert.ok(all.spring.top.includes('grass-top') && all.spring.three);
  for (const [name, p] of Object.entries(all)){
    assert.equal(p.top.length > 0, !!(THEME_KIT[name] && THEME_KIT[name].top), name + ' top-down');
    if (p.three) assert.ok(THEMES_3D[name], name + ' has a 3D place');
  }
});

test('the starter refuses what does not exist, so a game cannot quietly draw new scenery', () => {
  assert.throws(() => startTheme('nowhere'), /no theme/);
  assert.throws(() => startTheme('spring', 'sideways'), /no view/);
  assert.throws(() => startTheme('spring', '3d'), /kit3d/);
  assert.throws(() => startTheme('summer', 'top'), /no top-down pieces/);
  assert.deepEqual(VIEWS, ['side', 'top', '25d', '3d']);
});

test('without its pictures a theme is not ready and stamps nothing (the game draws its fallback)', () => {
  const bg = startTheme('spring', 'top');
  assert.equal(bg.ready(), false);
  assert.equal(bg.stamp({}, 'tree', 10, 10, 50), false);
  assert.equal(bg.stamp({}, 'castle', 10, 10, 50), false);
  const fills = [];
  const c = { set fillStyle(v){ fills.push(v); }, fillRect(){ fills.push('rect'); } };
  assert.equal(bg.draw(c, 100, 50), false);
  assert.deepEqual(fills, [color('meadow.grass'), 'rect']);
});
