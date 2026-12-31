import test from 'node:test';
import assert from 'node:assert/strict';

const V = (name, lang = 'en-US', localService = true) => ({ name, lang, localService });

import { statSync } from 'node:fs';
import { clipsFor, lineTime, voice as said, SPEAKERS, clipUrl } from '../src/audio/voice.js';
import { LINES } from '../src/audio/voice-lines.js';
import { lines as script, storyLines } from '../tools/voice-script.mjs';
import { stub } from '../src/audio/sound.js';

const REC = { 'Low branch! Duck!': { who: 'nova', secs: 1.5, file: 'AAA' }, 'Blue, great dodging!': { who: 'nova', secs: 1, file: 'BBB' }, 'Green, super running!': { who: 'nova', secs: 1.2, file: 'CCC' } };


/* (The tests of the computer's own voices are gone with them: Orlis never uses speech synthesis, owner 2026-12-01; see no-speech-synthesis.test.mjs.) */

test('a recorded line is found by its exact words; a line of recorded sentences, a sentence at a time; anything else, not at all', () => {
  assert.deepEqual(clipsFor('Low branch! Duck!', REC).map(c => c.file), ['AAA']);
  assert.deepEqual(clipsFor('Blue, great dodging! Green, super running!', REC).map(c => c.file), ['BBB', 'CCC']);
  assert.equal(clipsFor('Blue, great dodging! Orange, super running!', REC), null, 'not half recorded, half the computer');
  assert.equal(clipsFor('Low branch!', REC), null);
});

test('every recording is of a line still in the game, by who says it, and timed by its real length', () => {
  const now = new Map(script().map(l => [l.text, l.who]));
  assert.ok(Object.keys(LINES).length > 0);
  for (const [text, r] of Object.entries(LINES)){
    assert.equal(now.get(text), r.who, `"${text}" is no longer said - re-run tools/record-voice.mjs`);
    assert.ok(r.secs > 0.3 && statSync(new URL(clipUrl(r))).size > 1000, text);
    assert.equal(lineTime(text, r.who), r.secs + 0.2);
  }
});

test('every line Nova says in the story is recorded, and only Nova has a voice', () => {
  for (const { text } of storyLines()) assert.ok(clipsFor(text), `"${text}" is not recorded - run tools/record-voice.mjs`);
  assert.deepEqual(Object.keys(SPEAKERS).filter(k => SPEAKERS[k].voice), ['nova']);
});

test('the script has the game\'s lines: the level\'s, the ones written in, and each way a template comes out', () => {
  const all = script().map(l => l.text);
  for (const t of ['Duck!', 'Clean. The planet. Of everything.', 'Crew! Are you okay? Give me a wiggle!', 'Shh. Tiptoe, and freeze if she looks.',
    'Run! Run round the ring!', 'Freeze on red!', 'Purple, brilliant teamwork!', 'Pop Orange\'s bubble!', 'Traps on the left, who knows what on the right. Your call!'])
    assert.ok(all.includes(t), t);
  assert.ok(!all.some(t => t === t.toUpperCase()), 'not the words under her window');
});

test('a recorded line plays the recording, not the computer voice; a new one cuts it off, a polite one waits, hush stops it all', async () => {
  const text = Object.keys(LINES).find(t => LINES[t].who === 'nova');
  const played = [], spoke = [];
  globalThis.Audio = function(src){ this.src = src; this.paused = false; played.push(this); };
  globalThis.Audio.prototype.play = function(){ return Promise.resolve(); };
  globalThis.Audio.prototype.pause = function(){ this.paused = true; };
  globalThis.speechSynthesis = { getVoices: () => [V('Microsoft Aria Online (Natural)', 'en-US', false)], cancel(){ spoke.push('cancel'); }, speak(u){ spoke.push(u.text); }, addEventListener(){} };
  globalThis.SpeechSynthesisUtterance = function(t){ this.text = t; };
  try {
    said.say(text, 'nova');
    assert.equal(played.length, 1);
    assert.equal(played[0].src, clipUrl(LINES[text]));
    assert.ok(played[0].src.endsWith(`/assets/voice/${LINES[text].file}.mp3`));
    assert.ok(!spoke.some(s => s === text), 'not said by the computer too');
    assert.ok(said.playing);

    said.say(text, 'nova', true);
    assert.equal(played.length, 1, 'polite: waits its turn');
    played[0].onended();
    await new Promise(r => setTimeout(r, 200));
    assert.equal(played.length, 2, 'then plays');

    said.say(text, 'nova');
    assert.ok(played[1].paused, 'a new line cuts in');
    said.hush();
    assert.ok(played[2].paused && !said.playing, 'hush stops it');

    said.say('A line nobody recorded!', 'nova'); said.say(text, 'cubo');
    assert.ok(!spoke.length, 'the computer never says anything, not even a line with no recording');

    const n = played.length;
    stub.muted = true; said.say(text, 'nova'); stub.muted = false;
    stub.quiet = true; said.say(text, 'nova'); stub.quiet = false;
    assert.equal(played.length, n, 'nothing while muted, or in a trailer');
  } finally {
    said.hush();
    delete globalThis.Audio; delete globalThis.speechSynthesis; delete globalThis.SpeechSynthesisUtterance;
  }
});
