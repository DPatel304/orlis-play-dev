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

/* THE BASE (0157): pieces every theme shares, by kind, with a theme's swaps and tints */
import { readdirSync } from 'node:fs';
import { BASE, BASE_GROUPS, baseFor } from '../src/kit2d/index.js';
import { BASE_MODELS } from '../src/kit3d/index.js';
const PILOT = readdirSync(new URL('../src/art/pilot/', import.meta.url)).map(f => f.replace(/~\d+\.webp$|\.webp$/, ''));
const MODELS = readdirSync(new URL('../src/art/models/', import.meta.url)).map(f => f.replace(/\.glb$/, ''));

test('every base kind is in exactly one group and names a painted slot that exists', () => {
  const grouped = Object.values(BASE_GROUPS).flat();
  assert.deepEqual([...grouped].sort(), Object.keys(BASE).sort());
  assert.equal(new Set(grouped).size, grouped.length);
  for (const [kind, id] of Object.entries(BASE)) assert.ok(PILOT.includes(id), kind + ': no picture for slot ' + id);
});

test('a theme swaps a base kind for its own piece, or takes it away; every swap names a real slot', () => {
  assert.equal(baseFor('spring').cloud, 'cloud-puffy');
  assert.equal(baseFor('neon').cloud, 'wisp');
  assert.equal(baseFor('neon').sun, undefined);
  assert.equal(baseFor('outer').cloud, 'cloud-dino');
  for (const [name, k] of Object.entries(THEME_KIT)){
    for (const [kind, to] of Object.entries(k.swap || {})){
      assert.ok(kind in BASE, name + ' swaps unknown kind ' + kind);
      if (to) assert.ok(PILOT.includes(to), name + ': no picture for ' + to);
    }
    for (const [kind, col] of Object.entries(k.tint || {})){ assert.ok(kind in BASE, name + ' tints ' + kind); assert.match(color(col), /^#/); }
  }
  assert.throws(() => baseFor('nowhere'), /no theme/);
});

test('every theme hands a game the base, and places nothing without its pictures', () => {
  for (const name of Object.keys(THEMES)){
    const bg = startTheme(name, 'side');
    assert.deepEqual(bg.base, baseFor(name));
    assert.equal(typeof bg.place, 'function');
    assert.equal(bg.place({}, 'bird', 10, 10, 50), false);
    assert.equal(bg.place({}, 'castle', 10, 10, 50), false);
    assert.deepEqual(themePieces()[name].base, [...new Set(Object.values(baseFor(name)))]);
  }
});

test('the base 3D models are real Blender slots for real base kinds', () => {
  for (const [kind, slot] of Object.entries(BASE_MODELS)){
    assert.ok(kind in BASE, 'unknown base kind ' + kind);
    assert.ok(MODELS.includes(slot), kind + ': no model ' + slot);
  }
});
