/* The kit is the list of what games may ask the toolbox for, and the list is steady (0302): no name goes, and a new one is added on purpose. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { exportsOf, KITS, listed } from '../tools/kit-list.mjs';

for (const kit of KITS) test(`kit/${kit}.js is what kit/names.json says`, async () => {
  const now = await exportsOf(kit), list = [...listed()[kit].core, ...listed()[kit].more];
  assert.deepEqual(list.filter(n => !now.includes(n)), [], 'a name left the kit: downloaded games may still use it (0140), so keep it');
  assert.deepEqual(now.filter(n => !list.includes(n)), [], 'new names in the kit: is there one on the list that does it already (docs/kit-list.md)? If it is really needed, node tools/kit-list.mjs --write');
});
