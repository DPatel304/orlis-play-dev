/* docs/decisions/CURRENT.md ("Where we stand") sums up the rules in force. Every record it cites must exist (and the link must point at that
   record's file), and no cited record may be superseded, replaced: cite the newer record instead. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIR, readRecords, citations } from '../../tools/decisions-lib.mjs';

const current = readFileSync(new URL('CURRENT.md', DIR), 'utf8');
const records = new Map(readRecords().map(r => [r.n, r]));
const cited = citations(current);

test('CURRENT.md cites records', () => {
  assert.ok(cited.length > 50, 'expected many record links in CURRENT.md');
});

test('every record cited in CURRENT.md exists and the link points at its file', () => {
  for (const c of cited) {
    const r = records.get(c.n);
    assert.ok(r, `CURRENT.md cites ${c.n}, which does not exist`);
    assert.equal(c.file, r.file, `link for ${c.n} should point at ${r.file}`);
  }
});

test('no record cited in CURRENT.md is superseded or replaced', () => {
  for (const n of new Set(cited.map(c => c.n))) {
    const r = records.get(n);
    assert.ok(!/^(Superseded|Replaced)/i.test(r.status), `${n} is "${r.status}": cite the record that replaced it in CURRENT.md`);
  }
});
