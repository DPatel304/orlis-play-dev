/* Every painted picture is a lossy WebP (quality 95 looks the same): a lossless one is about five times the size. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
test('no picture is saved lossless', () => {
  for (const dir of ['pilot', 'covers']){
    const at = new URL(`../src/art/${dir}/`, import.meta.url);
    for (const f of readdirSync(at).filter(f => f.endsWith('.webp'))) assert.ok(!readFileSync(new URL(f, at)).subarray(0, 64).includes('VP8L'), `${dir}/${f} is lossless: save it again as WebP quality 95`);
  }
});
