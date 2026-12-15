/* "Quit Orlis?" (the owner, 2026-12-15): on the real page in headless Chromium (quit-e2e.node.mjs, run in a plain Node process: see
   pad-page.test.mjs for why). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('on the real page, Back on Home asks "Quit Orlis?" and Quit closes the app (headless Chromium)', async () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const child = spawn(process.execPath, ['--test', new URL('./quit-e2e.node.mjs', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: new URL('..', import.meta.url).pathname });
  let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  const code = await new Promise((resolve) => child.on('close', resolve));
  assert.equal(code, 0, 'the quit end-to-end test failed:\n' + out.slice(-6000));
  assert.match(out, /# fail 0/); assert.match(out, /# pass [1-9]/);
});
