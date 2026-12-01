/* The beat grid in tools/build-song.mjs: it measures a song's tempo and first beat from its audio, and writes them into data.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { fft, measureBeats, decodeMono, plannedBpm } from '../tools/build-song.mjs';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { SONGS } from '../src/audio/songs.js';

const SR = 22050;
const master = (id) => fileURLToPath(new URL(`../../docs/songs/audio/${id}.mp3`, import.meta.url));

/* a made-up song: a kick on every beat, a snare noise on the backbeats, a hat on every half beat (the half beats are as loud as the beats,
   to make the off-beat the easy mistake) */
function clicks(bpm, first, secs = 30){
  const x = new Float32Array(SR * secs); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const per = 60 / bpm;
  for (let n = 0; ; n++){
    const t = first + n * per; if (t >= secs - 0.5) break;
    const i0 = Math.round(t * SR);
    for (let j = 0; j < SR * 0.12; j++) x[i0 + j] += 0.8 * Math.exp(-j / (SR * 0.03)) * Math.sin(2 * Math.PI * (110 - 30 * j / (SR * 0.12)) * j / SR);
    const o = Math.round((t + per / 2) * SR);
    for (let j = 0; j < SR * 0.05; j++) x[o + j] += 0.6 * Math.exp(-j / (SR * 0.01)) * r() * 2;
    if (n % 2) for (let j = 0; j < SR * 0.08; j++) x[i0 + j] += 0.5 * Math.exp(-j / (SR * 0.02)) * r() * 2;
  }
  return x;
}
/* the distance between two times, on a grid of period per (the first beat is only known up to whole beats) */
const off = (a, b, per) => { const d = (((a - b) % per) + per) % per; return Math.min(d, per - d); };

test('the FFT finds a pure tone in its bin', () => {
  const n = 256, re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = Math.sin(2 * Math.PI * 17 * i / n);
  fft(re, im);
  let top = 0; for (let k = 1; k < n / 2; k++) if (Math.hypot(re[k], im[k]) > Math.hypot(re[top], im[top])) top = k;
  assert.equal(top, 17);
  assert.ok(Math.hypot(re[17], im[17]) > n / 2 * 0.99);
});

test('measuring a made-up song: the tempo and the first beat come back, including when the half beats are as loud', () => {
  for (const [bpm, first] of [[120, 0.3], [120, 0.032], [120, 0.123], [112, 0.2], [126, 0.37]]){
    const m = measureBeats(clicks(bpm, first), SR, 120);
    assert.ok(Math.abs(m.bpm - bpm) < 0.05, `bpm ${bpm} measured as ${m.bpm}`);
    assert.ok(off(m.firstBeat, first, 60 / bpm) < 0.01, `first beat ${first} measured as ${m.firstBeat}`);
    assert.ok(m.kickOnVsOff > 2, 'the kick band is clearly on the beat');
  }
});

test('the plan\'s bpm is read from its styles', () => {
  assert.equal(plannedBpm({ positive_global_styles: ['funky', '120 bpm'] }), 120);
  assert.equal(plannedBpm({ positive_global_styles: ['slow 96 BPM'] }), 96);
  assert.equal(plannedBpm({ positive_global_styles: [] }), 120);
});

test('data.js carries bpm and firstBeat for every shipped song, and they are what the master measures', () => {
  for (const id of Object.keys(SONGS)){
    const d = SONG_DATA[id];
    assert.equal(typeof d.bpm, 'number'); assert.equal(typeof d.firstBeat, 'number');
    assert.equal(SONGS[id].bpm, d.bpm); assert.equal(SONGS[id].firstBeat, d.firstBeat);
    assert.ok(d.bpm > 60 && d.bpm < 200);
    const m = measureBeats(decodeMono(master(id)), SR, 120);
    assert.ok(Math.abs(m.bpm - d.bpm) < 0.05, `${id}: data.js says ${d.bpm}, the master measures ${m.bpm} (rerun tools/build-song.mjs)`);
    assert.ok(off(m.firstBeat, d.firstBeat, 60 / d.bpm) < 0.01, `${id}: first beat ${d.firstBeat} against ${m.firstBeat}`);
    assert.equal(m.lastHit, d.lastHit);
    /* the measurement is trusted: the tempo is clearly the best one and the kick band picks the beat in every stretch */
    assert.ok(m.tempoVsOff1 > 2 && m.chunksAgree === m.chunks, `${id}: tempo ${m.tempoVsOff1}, beat chosen in ${m.chunksAgree}/${m.chunks}`);
  }
});
