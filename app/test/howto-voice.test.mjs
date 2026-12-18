/* Cubo says How to play's line (decision 0196): recorded once (tools/record-howto-voice.mjs), shipped beside the app, played by the shell as the line appears. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { HOWTO_VOICE, howtoVoice } from '../src/audio/howto-voice.js';
import { cueFor } from '../src/audio/cues.js';
import { LINES, fileOf } from '../tools/record-howto-voice.mjs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('every line has its recording, and every recording a line', () => {
  assert.deepEqual(Object.keys(HOWTO_VOICE).sort(), [...LINES].sort());
  const dir = new URL('../src/audio/cues/howto/', import.meta.url);
  for (const t of LINES){
    const v = HOWTO_VOICE[t];
    assert.ok(existsSync(new URL(fileOf(t) + '.ogg', dir)), 'recorded: ' + t);
    assert.ok(v.secs > 0.3 && v.secs < 3, 'short: ' + t + ' ' + v.secs);
    assert.deepEqual(cueFor(v.id), { src: v.src, secs: v.secs }, 'a cue the player can play');
  }
  assert.equal(readdirSync(dir).length, LINES.length, 'no stray files');
});

test('howtoVoice finds a line by its words, and nothing for a line with none', () => {
  assert.equal(howtoVoice('Pop the balloons!').id, 'howto-pop-the-balloons');
  assert.equal(howtoVoice(' Pop the balloons! ').id, 'howto-pop-the-balloons');
  assert.equal(howtoVoice('Something new'), null);
  assert.equal(howtoVoice(null), null);
});

test('the shell opens them with the round and says each once, as it appears (0197: each step in turn), only for How to play (not Play again)', () => {
  assert.match(main, /if \(start\.how\) for \(const l of linesOf\(hw\)\)\{ const v = howtoVoice\(l\.text\); if \(v\) songPlayer\.prepareShot\(v\.id\); \}/);
  assert.match(main, /if \(start\.how && vi < ls\.length && start\.t >= START\.lineAt \+ vi \* START\.step\)\{ start\.voiced = vi \+ 1; const v = howtoVoice\(ls\[vi\]\.text\); if \(v\) songPlayer\.shot\(v\.id\); \}/);
});
