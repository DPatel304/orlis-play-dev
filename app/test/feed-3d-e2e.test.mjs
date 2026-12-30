/* The 3D games from the games feed end to end (services/sandbox.js): the tests live in feed-3d-e2e.node.mjs and run in a plain Node process (see pad-page.test.mjs for why). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('3D games from the feed run in the sealed worker and look like the built-in ones (headless Chromium)', { timeout: 700000 }, async () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const child = spawn(process.execPath, ['--test', new URL('./feed-3d-e2e.node.mjs', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: new URL('..', import.meta.url).pathname });
  let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  const code = await new Promise((resolve) => child.on('close', resolve));
  assert.equal(code, 0, 'the 3D feed games end-to-end test failed:\n' + out.slice(-8000));
  assert.match(out, /# fail 0/);
  assert.match(out, /# pass [1-9]/);
});
