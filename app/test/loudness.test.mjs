/* Decision 0092: every song is -14 LUFS (within 1 LU) with a true peak of at most -1 dBTP; the recorded cues sit over a ducked song; the songs' timing was not moved.
   The checked-in measurement (src/audio/loudness.json, made by tools/loudness.mjs --write) is always checked; when ffmpeg is there the real files are measured again and must agree. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TARGETS, measure, haveFfmpeg, idsIn, CUE_DIR, CUE_LUFS } from '../tools/loudness.mjs';
import { songFile, songIds } from '../tools/asset-use.mjs';
import { DUCK } from '../src/audio/songs.js';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { CUES } from '../src/audio/cues.js';

const table = JSON.parse(readFileSync(fileURLToPath(new URL('../src/audio/loudness.json', import.meta.url)), 'utf8'));
const read = (p) => readFileSync(fileURLToPath(new URL(p, import.meta.url)), 'utf8');
const SONGS = songIds(), CUE_IDS = idsIn(CUE_DIR);

test('the targets are the decision\'s: songs -14 LUFS (within 1 LU) and a true peak of at most -1 dBTP', () => {
  assert.equal(TARGETS.songLufs, -14); assert.equal(TARGETS.songTolerance, 1); assert.equal(TARGETS.truePeakMax, -1);
  /* Rocket Race's song left the app (the owner's asset review, 2026-12-11); its grid stays in data.js for the unlisted module White Water borrows from */
  const RETIRED = new Set(['rocket-race']);
  assert.deepEqual(SONGS, Object.keys(SONG_DATA).filter(id => !RETIRED.has(id)).sort(), 'every shipped song is in the table');
  assert.deepEqual(Object.keys(table.songs).sort(), SONGS, 'the checked-in measurement has every song');
  assert.deepEqual(Object.keys(table.cues).sort(), CUE_IDS, 'and every cue');
});

test('every song is -14 LUFS integrated, within 1 LU, and its true peak is at most -1 dBTP (the checked-in measurement)', () => {
  for (const id of SONGS){
    const m = table.songs[id];
    assert.ok(Math.abs(m.lufs - TARGETS.songLufs) <= TARGETS.songTolerance, `${id}: ${m.lufs} LUFS`);
    assert.ok(m.tp <= TARGETS.truePeakMax, `${id}: ${m.tp} dBTP`);
  }
  const spread = Math.max(...SONGS.map(id => table.songs[id].lufs)) - Math.min(...SONGS.map(id => table.songs[id].lufs));
  assert.ok(spread <= 0.5, 'the songs sit within half a LU of one another: ' + spread.toFixed(1));
});

test('the recorded cues speak over a song turned down to half: about 7 LU over it, and as clean at the top', () => {
  assert.equal(DUCK, TARGETS.duck, 'the duck the loudness was worked out for');
  const ducked = TARGETS.songLufs + 20 * Math.log10(DUCK);
  for (const id of Object.keys(CUE_LUFS)){
    const m = table.cues[id];
    assert.ok(Math.abs(m.lufs - CUE_LUFS[id]) <= TARGETS.cueTolerance, `${id}: ${m.lufs} LUFS`);
    assert.ok(m.tp <= TARGETS.truePeakMax, `${id}: ${m.tp} dBTP`);
    assert.ok(m.lufs - ducked >= 6, `${id} is ${(m.lufs - ducked).toFixed(1)} LU over the ducked song (at least 6: speech over a music bed)`);
    assert.ok(m.lufs - ducked <= 9, `and not shouting: ${(m.lufs - ducked).toFixed(1)}`);
  }
  /* the launch sting plays alone, one strike: it stays under the ceiling and keeps its strike (it is not squashed to a loudness) */
  assert.ok(table.cues['orlis-launch-sting'].tp <= TARGETS.truePeakMax && table.cues['orlis-launch-sting'].tp >= -3, 'peaks at the ceiling');
  assert.deepEqual(Object.keys(CUES).sort(), CUE_IDS, 'the cue list is the files');
});

test('tools/build-song.mjs makes songs land on the target (a gain, a limiter that gives its delay back, the same Opus settings), so future builds do too', () => {
  const src = read('../tools/build-song.mjs'), tool = read('../tools/loudness.mjs');
  assert.match(src, /import \{ normalise, TARGETS \} from '\.\/loudness\.mjs'/);
  assert.match(src, /normalise\(master, songFile\(id\)/);
  assert.match(tool, /'-c:a', 'libopus', '-b:a', bitrate, '-vbr', 'constrained'/, 'Opus, constrained VBR, as before');
  assert.match(tool, /bitrate = '64k'/, '64 kbps for a song');
  assert.match(tool, /alimiter=.*atrim=start=\$\{LIMITER_DELAY\}.*apad/, 'the limiter\'s look-ahead delay is cut off the front and given back at the end');
});

const ff = haveFfmpeg();
test('with ffmpeg: the real files measure what the checked-in table says (and so meet the target)', { skip: ff ? false : 'ffmpeg is not here: the checked-in measurement above is what is checked' }, () => {
  for (const id of SONGS){
    const m = measure(songFile(id));
    assert.ok(Math.abs(m.lufs - TARGETS.songLufs) <= TARGETS.songTolerance, `${id}: ${m.lufs} LUFS`);
    assert.ok(m.tp <= TARGETS.truePeakMax, `${id}: ${m.tp} dBTP`);
    assert.ok(Math.abs(m.lufs - table.songs[id].lufs) <= 0.2 && Math.abs(m.tp - table.songs[id].tp) <= 0.2, `${id}: the table is out of date (run node tools/loudness.mjs --write)`);
  }
  for (const id of CUE_IDS){
    const m = measure(`${CUE_DIR}${id}.ogg`);
    assert.ok(m.tp <= TARGETS.truePeakMax, `${id}: ${m.tp} dBTP`);
    assert.ok(Math.abs(m.lufs - table.cues[id].lufs) <= 0.2, `${id}: the table is out of date`);
  }
});
