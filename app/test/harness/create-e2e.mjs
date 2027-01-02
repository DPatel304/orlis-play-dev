/* Cubo's Create end to end (decision 0060): the Create tab driven by the remote, by the mouse and by a scripted body, to a saved, playing game and
   back (headless Chromium). The tests live in ../cubo-create-e2e.node.mjs and run in plain Node processes (see pad-page.test.mjs for why), shared
   over the files cubo-create-e2e-<n>.test.mjs (numbered from 1): each runs its part, so they go side by side. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { basename } from 'node:path';

const TESTS = new URL('..', import.meta.url), FILE = /^cubo-create-e2e-(\d+)\.test\.mjs$/;
export function createPart(url){
  const part = `${basename(url).match(FILE)[1]}/${readdirSync(TESTS).filter(f => FILE.test(f)).length}`;
  test(`Cubo's Create from the real page, part ${part} (headless Chromium)`, async () => {
    const env = { ...process.env, E2E_PART: part }; delete env.NODE_TEST_CONTEXT;
    const child = spawn(process.execPath, ['--test', new URL('cubo-create-e2e.node.mjs', TESTS).pathname], { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: new URL('..', TESTS).pathname });
    let out = ''; child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { out += d; });
    const code = await new Promise((resolve) => child.on('close', resolve));
    assert.equal(code, 0, 'the Cubo\'s Create end-to-end tests failed:\n' + out.slice(-8000));
    assert.match(out, /# fail 0/);
    assert.match(out, /# pass [1-9]/);
  });
}
