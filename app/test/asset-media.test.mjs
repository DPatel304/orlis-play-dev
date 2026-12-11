import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/* The server's asset review page (/assets) carries the art slots, songs and cues as a generated module (server/src/assets-media.gen.js, made
   by tools/asset-media.mjs). A picture, song or cue added, renamed or removed without making it again would be missing from the page (or
   listed when it is gone): this says so, and how to fix it. */
test('the asset review page has every art slot version, song and cue (tools/asset-media.mjs --check)', () => {
  const tool = fileURLToPath(new URL('../tools/asset-media.mjs', import.meta.url));
  let out = '';
  try { out = execFileSync(process.execPath, [tool, '--check'], { encoding: 'utf8' }); }
  catch (e){ assert.fail(String(e.stdout || e.message).trim()); }
  assert.match(out, /^in step/);
});
