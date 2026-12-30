/* Every painted picture is a lossy WebP (quality 95 looks the same): a lossless one is about five times the size. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
test('no picture is saved lossless', () => {
  const src = new URL('../src/', import.meta.url);
  for (const f of readdirSync(src, { recursive: true }).filter(f => f.endsWith('.webp'))) assert.ok(!readFileSync(new URL(f, src)).subarray(0, 64).includes('VP8L'), `${f} is lossless: save it again as WebP quality 95`);
});
