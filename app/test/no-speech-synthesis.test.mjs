/* The computer's own voice (the browser's speech synthesis, Windows' text-to-speech) is never used anywhere in Orlis (owner,
   2026-12-01: "I want that completely removed from Orlis entirely and don't want it to exist in any games"). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { NO_SPEECH } from '../src/services/sandbox.js';

const ROOT = new URL('../../', import.meta.url).pathname;
const SPEECH = /speechSynthesis|SpeechSynthesisUtterance|webkitSpeech/;
function files(dir, out = []){
  for (const n of readdirSync(dir)){
    if (n === 'node_modules' || n === 'dist' || n.startsWith('.')) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(m?js|html)$/.test(n) && !/\.gen\.js$/.test(n)) out.push(p);
  }
  return out;
}

test('no app, game, kit or server code uses the computer\'s voice (the sandbox\'s blocker is the one place that names it)', () => {
  const dirs = ['app/src', 'app/kit', 'app/client', 'app/tools', 'server/src', 'kit'].map(d => join(ROOT, d));
  const hits = [];
  for (const d of dirs){ try { statSync(d); } catch { continue; } for (const f of files(d)) if (SPEECH.test(readFileSync(f, 'utf8'))) hits.push(f.slice(ROOT.length)); }
  assert.deepEqual(hits, ['app/src/services/sandbox.js'], 'only the blocker in the sandbox names it');
});

test('every store game\'s sealed frame takes the computer\'s voice away before the game\'s own code runs', () => {
  const src = readFileSync(join(ROOT, 'app/src/services/sandbox.js'), 'utf8');
  /* (the game's code itself runs in a worker started by the frame, and workers have no speech synthesis at all) */
  assert.match(src, /<body><script>\$\{NO_SPEECH\}<\/script><script type="text\/plain" id="g">\$\{safe\}<\/script><script>\$\{BOOT\}<\/script>/, 'the blocker runs first, before the frame starts the game');
  const win = { speechSynthesis: { speak(){} }, SpeechSynthesisUtterance: function(){} };
  win.window = win;
  vm.runInNewContext(NO_SPEECH, win);
  assert.equal(win.speechSynthesis, undefined);
  assert.equal(win.SpeechSynthesisUtterance, undefined);
  vm.runInNewContext('try { window.speechSynthesis = { speak(){} } } catch (e) {}', win);
  assert.equal(win.speechSynthesis, undefined, 'and a game cannot put it back');
});

test('nothing in a round is said aloud: the shell no longer hands the HUD a voice', () => {
  const main = readFileSync(join(ROOT, 'app/src/main.js'), 'utf8');
  assert.ok(!/hud\.speak\s*=\s*\(/.test(main), 'hud.speak is never set');
});
