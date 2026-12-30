/* Games downloaded when picked, end to end (services/own-games.js): the tests live in own-games-e2e.node.mjs and run in a plain Node process (see pad-page.test.mjs for why). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

test('a game picked on Home downloads, plays, and stays on the TV (headless Chromium)', { timeout: 400000 }, async () => {
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
  const child = spawn(process.execPath, ['--test', new URL('./own-games-e2e.node.mjs', import.meta.url).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: new URL('..', import.meta.url).pathname });
  let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
  const code = await new Promise((resolve) => child.on('close', resolve));
  assert.equal(code, 0, 'the downloaded games end-to-end test failed:\n' + out.slice(-8000));
  assert.match(out, /# fail 0/);
  assert.match(out, /# pass [1-9]/);
});
