/* Look sheets (src/kit3d/look-sheets.js; rule 15 of the new-game guide): every 3D model of a creature or thing has a row beside its 2D version,
   every row names its 2D and 3D tiles and says whether they match (with a note when they do not), and each sheet's picture is in docs/kit3d/look-sheets/. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHEETS, LOOK_ROWS, NO_ROW, slotsOf } from '../src/kit3d/look-sheets.js';

const here = dirname(fileURLToPath(import.meta.url));
const MODELS = readdirSync(join(here, '../src/art/models')).filter(f => f.endsWith('.glb')).map(f => f.replace(/\.glb$/, ''));
const PICS = new Set(readdirSync(join(here, '../src/art/pilot')).filter(f => f.endsWith('.webp')).map(f => f.replace(/\.webp$/, '').split('~')[0]));
for (const k of ['', '-wide']) PICS.add('tree-green' + k);   /* (made from the autumn trees: art-slots.js DERIVED) */

test('every 3D model of a creature or thing has a look-sheet row', () => {
  const drawn = new Set(slotsOf());
  const missing = MODELS.filter(s => !drawn.has(s) && !NO_ROW.includes(s));
  assert.deepEqual(missing, [], `no look sheet for: ${missing.join(', ')} (add a row to src/kit3d/look-sheets.js, or NO_ROW for a place or a part)`);
});

test('every row is complete: a sheet, 3D tiles, a verdict, a note for a mismatch, and real 2D pictures and 3D models', () => {
  const ids = new Set();
  for (const r of LOOK_ROWS){
    assert.ok(SHEETS[r.sheet], `${r.id}: unknown sheet ${r.sheet}`);
    assert.ok(!ids.has(r.id), `${r.id} twice`); ids.add(r.id);
    assert.ok(r.three.length > 0, `${r.id}: no 3D tile`);
    assert.equal(typeof r.ok, 'boolean', `${r.id}: ok must be true or false`);
    if (!r.ok) assert.ok(r.note && r.note.length > 10, `${r.id}: a mismatch needs a note saying what differs`);
    if (!r.two.length) assert.equal(r.ok, false, `${r.id}: no 2D version is a mismatch`);
    for (const t of r.two){
      assert.match(t, /^(pic:|code:(ball|umbrella|dino:\w+|theme:\w+)$|cubo:\w+$|cover:[\w-]+$)/, `${r.id}: 2D tile ${t}`);
      if (t.startsWith('pic:')) assert.ok(PICS.has(t.slice(4)), `${r.id}: no picture ${t}`);
    }
    for (const t of r.three){
      assert.match(t, /^((model|lit):[\w-]+(@[-\d.,]+)?|cubo3d:\w+@(front|back|three)|place:(spring|summer)|cover:[\w-]+)$/, `${r.id}: 3D tile ${t}`);
      const m = /^(?:model|lit):([\w-]+)/.exec(t); if (m) assert.ok(MODELS.includes(m[1]), `${r.id}: no model ${m[1]}`);
    }
  }
});

test('each sheet has its picture in docs/kit3d/look-sheets/', () => {
  for (const s of Object.keys(SHEETS)) assert.ok(existsSync(join(here, `../../docs/kit3d/look-sheets/${s}.jpg`)), `docs/kit3d/look-sheets/${s}.jpg (node tools/look-sheets.mjs ${s})`);
});
