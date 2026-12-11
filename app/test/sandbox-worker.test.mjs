/* The sealed frame in headless Chromium (safety guards plan, 2026-12-11): the tests live in sandbox-worker.node.mjs and run in their own
   Node process, as the other browser tests do. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('a Store game runs in a worker inside its sealed frame: an endless loop cannot freeze the app, the walls hold, old games play (headless Chromium)', async () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const child = spawn(process.execPath, ['--import', './test/harness/register.mjs', '--test', new URL('./sandbox-worker.node.mjs', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: new URL('..', import.meta.url).pathname });
  let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  const code = await new Promise((resolve) => child.on('close', resolve));
  assert.equal(code, 0, 'the sandbox browser tests failed:\n' + out.slice(-8000));
  assert.match(out, /# fail 0/);
  assert.match(out, /# pass [1-9]/);
});
