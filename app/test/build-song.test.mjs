/* The beat grid in tools/build-song.mjs: it measures a song's tempo and first beat from its audio, and writes them into data.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { fft, measureBeats, decodeMono, plannedBpm, bandCall, verdict, N_DECIDE, T_DECIDE, songOnly, songStages, gridsOf, sectionsOfTimes } from '../tools/build-song.mjs';
import { readFileSync } from 'node:fs';
import { SONG_DATA } from '../src/audio/songs/data.js';
import { SONGS } from '../src/audio/songs.js';

const SR = 22050;
const master = (id) => fileURLToPath(new URL(`../../docs/songs/audio/${id}.mp3`, import.meta.url));

/* a made-up song: a kick on every beat, a snare noise on the backbeats, a hat on every half beat (the half beats are as loud as the beats,
   to make the off-beat the easy mistake). noKick = [from, to) seconds in which the kick, the snare and the hat are all gone (a silent breakdown: a lone hat on the half beats would leak into the kick band and vote for the half beat, which the rule rightly treats as a contradiction) */
function clicks(bpm, first, secs = 30, noKick = null){
  const x = new Float32Array(SR * secs); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const per = 60 / bpm;
  for (let n = 0; ; n++){
    const t = first + n * per; if (t >= secs - 0.5) break;
    const i0 = Math.round(t * SR);
    const dropped = noKick && t >= noKick[0] && t < noKick[1];
    if (!dropped) for (let j = 0; j < SR * 0.12; j++) x[i0 + j] += 0.8 * Math.exp(-j / (SR * 0.03)) * Math.sin(2 * Math.PI * (110 - 30 * j / (SR * 0.12)) * j / SR);
    const o = Math.round((t + per / 2) * SR);
    for (let j = 0; j < SR * 0.05; j++) x[o + j] += (dropped ? 0 : 0.6) * Math.exp(-j / (SR * 0.01)) * r() * 2;
    if (n % 2 && !dropped) for (let j = 0; j < SR * 0.08; j++) x[i0 + j] += 0.5 * Math.exp(-j / (SR * 0.02)) * r() * 2;
  }
  return x;
}
/* a song of identical eighth notes (a kick and a noise burst on every half beat, nothing to say which is the beat): genuinely ambiguous */
function eighths(bpm, first, secs = 90){
  const x = new Float32Array(SR * secs); let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  for (let t = first; t < secs - 0.5; t += 30 / bpm){
    const i0 = Math.round(t * SR);
    for (let j = 0; j < SR * 0.12; j++) x[i0 + j] += 0.8 * Math.exp(-j / (SR * 0.03)) * Math.sin(2 * Math.PI * (110 - 30 * j / (SR * 0.12)) * j / SR);
    for (let j = 0; j < SR * 0.08; j++) x[i0 + j] += 0.5 * Math.exp(-j / (SR * 0.02)) * r() * 2;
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

test('the beat call: a stretch with no clear difference abstains, a witness needs N deciding stretches and none against', () => {
  assert.equal(bandCall([3, 4, 5, 3, 0.2, -0.5]).call, 1, 'four decide for the beat, two abstain: a consistent witness');
  assert.equal(bandCall([3, 4, 5, -2, 3, 3]).call, 0, 'one deciding stretch against the beat: not consistent');
  assert.equal(bandCall([3, 4, 5, 0.1, 0.2, 0.3]).call, 0, 'only three decide: too few');
  assert.equal(bandCall([T_DECIDE - 0.01, 9, 9, 9, 9, 9]).yes, 5, 'just under the threshold abstains');
  assert.equal(bandCall([-3, -4, -5, -3, 0, 0]).call, -1, 'a witness can be consistently for the half beat');
  assert.equal(N_DECIDE, 4);
  const k = (call) => ({ call }), top = (call) => ({ call });
  assert.equal(verdict({ kick: k(1), backbeat: k(-1), top: top(-1) }), 1, 'a consistent kick outranks off-beat hats');
  assert.equal(verdict({ kick: k(-1), backbeat: k(1), top: top(1) }), -1, 'a consistent kick that says half beat is not trusted as the beat');
  assert.equal(verdict({ kick: k(0), backbeat: k(1), top: top(1) }), 1, 'no kick: the backbeat band and the loudest onsets agree');
  assert.equal(verdict({ kick: k(0), backbeat: k(1), top: top(0) }), 0, 'no kick, and the loudest onsets cannot say: ambiguous');
  assert.equal(verdict({ kick: k(0), backbeat: k(1), top: top(-1) }), 0, 'no kick, and the witnesses disagree: ambiguous');
  assert.equal(verdict({ kick: k(0), backbeat: k(0), top: top(1) }), 0, 'one witness alone is not enough');
});

test('a song with a 28 second breakdown is still trusted: the silent stretches abstain, the rest decide', () => {
  const m = measureBeats(clicks(120, 0.123, 90, [31, 59]), SR, 120);
  assert.ok(off(m.firstBeat, 0.123, 0.5) < 0.01, `first beat measured as ${m.firstBeat}`);
  assert.ok(m.bands.kick.abstain >= 2, `the breakdown stretches abstain: ${JSON.stringify(m.bands.kick.ts)}`);
  assert.ok(m.bands.kick.yes >= N_DECIDE && m.bands.kick.no === 0, `the others decide for the beat: ${JSON.stringify(m.bands.kick.ts)}`);
  assert.ok(m.beatTrusted);
});

test('a genuinely ambiguous song (every half beat as loud and as full as every beat) is not trusted', () => {
  const m = measureBeats(eighths(120, 0.123), SR, 120);
  assert.ok(!m.beatTrusted, `bands ${JSON.stringify(m.bands.kick.ts)} ${JSON.stringify(m.bands.backbeat.ts)}`);
  assert.ok(m.bands.kick.call === 0 && m.bands.backbeat.call === 0, 'no witness decides');
});

test('the plan\'s bpm is read from its styles', () => {
  assert.equal(plannedBpm({ positive_global_styles: ['funky', '120 bpm'] }), 120);
  assert.equal(plannedBpm({ positive_global_styles: ['slow 96 BPM'] }), 96);
  assert.equal(plannedBpm({ positive_global_styles: [] }), 120);
  assert.equal(plannedBpm({ prompt: 'a lazy afternoon, strummed ukulele, 90 bpm, major key' }), 90, 'a song made from a prompt: the tempo is in the prompt');
});

test('data.js carries bpm and firstBeat for every shipped song, and they are what the master measures', () => {
  for (const id of Object.keys(SONGS)){
    const d = SONG_DATA[id];
    assert.equal(typeof d.bpm, 'number'); assert.equal(typeof d.firstBeat, 'number');
    assert.equal(SONGS[id].bpm, d.bpm); assert.equal(SONGS[id].firstBeat, d.firstBeat);
    assert.ok(d.bpm > 60 && d.bpm < 200);
    if (id === 'rocket-race') continue;          /* (its stages have their own test below: a countdown and freezes are in the file) */
    const m = measureBeats(decodeMono(master(id)), SR, plannedBpm(JSON.parse(readFileSync(new URL(`../../docs/songs/${id}.plan.json`, import.meta.url), 'utf8'))));      /* (the tempo the plan asked for: Sky Painter's is 90) */
    assert.ok(Math.abs(m.bpm - d.bpm) < 0.05, `${id}: data.js says ${d.bpm}, the master measures ${m.bpm} (rerun tools/build-song.mjs)`);
    assert.ok(off(m.firstBeat, d.firstBeat, 60 / d.bpm) < 0.01, `${id}: first beat ${d.firstBeat} against ${m.firstBeat}`);
    assert.equal(m.lastHit, d.lastHit);
    /* the measurement is trusted: the tempo is clearly the best one, and the beat (not the half beat) is called by a witness band that is
       consistent: at least 4 of its 6 stretches decide and none of the deciding ones says half beat (the other stretches abstain). This is as
       strict as the old "the kick band picks the beat in every stretch" wherever a stretch decides (one deciding stretch against fails, where
       before a single contrary comb fails too), but a stretch with no clear difference no longer counts as a vote against: Keep It Up's
       bass plays eighth notes, its kick band never decides, and its 1-4 kHz band decides for the beat in all six. */
    assert.ok(m.tempoVsOff1 > 2 && m.beatTrusted, `${id}: tempo ${m.tempoVsOff1}, kick ${JSON.stringify(m.bands.kick.ts)}, backbeat ${JSON.stringify(m.bands.backbeat.ts)}`);
  }
});

/* Two checks of Keep It Up's first beat that do not use the rule above: the loudest onsets of the whole band fall on whole beats of the grid
   much more often than on half beats, and the first strong low onset after the intro falls on a whole beat of it. */
test('keep-it-up: its first beat is confirmed by where the loudest onsets and the first low onset fall', () => {
  const d = SONG_DATA['keep-it-up'], sec = 60 / d.bpm;
  const m = measureBeats(decodeMono(master('keep-it-up')), SR, 120), e = m.env;
  const top = Float64Array.from(e).sort()[Math.floor(e.length * 0.97)];
  let onBeat = 0, onHalf = 0;
  for (let i = 1; i < e.length - 1; i++) if (e[i] >= top && e[i] >= e[i - 1] && e[i] >= e[i + 1]){
    const ph = ((((i / m.rate + 0.034 - d.firstBeat) / sec) % 1) + 1) % 1, nearBeat = Math.min(ph, 1 - ph) < 1 / 8, nearHalf = Math.abs(ph - 0.5) < 1 / 8;
    if (nearBeat) onBeat++; else if (nearHalf) onHalf++;
  }
  assert.ok(onBeat > onHalf * 1.15 && onBeat + onHalf > 150, `loudest onsets: ${onBeat} on the beat, ${onHalf} on the half beat`);
  const lows = Float64Array.from(m.low).sort(), lt = lows[Math.floor(lows.length * 0.96)];
  let first = -1; for (let i = 1; i < m.low.length - 1; i++) if (m.low[i] >= lt && m.low[i] >= m.low[i - 1] && m.low[i] >= m.low[i + 1]){ first = i / m.rate + 0.034; break; }
  const frac = ((((first - d.firstBeat) / sec) % 1) + 1) % 1;
  assert.ok(Math.min(frac, 1 - frac) < 0.05, `the first strong low onset at ${first.toFixed(3)} s is ${frac.toFixed(2)} of a beat from the grid`);
});

/* Rocket Race: the file has Cubo's countdown in front and a 3 s freeze after each spurt, so the grid is per stage (docs/songs/rocket-race.times.json) */
const timesOf = (id) => JSON.parse(readFileSync(fileURLToPath(new URL(`../../docs/songs/${id}.times.json`, import.meta.url)), 'utf8'));
test('rocket-race: the song stages joined measure as data.js says, and every full stage of the file agrees with its own grid', () => {
  const tm = timesOf('rocket-race'), d = SONG_DATA['rocket-race'], all = decodeMono(master('rocket-race')), per = 60 / d.bpm;
  const m = measureBeats(songOnly(all, tm, SR), SR, 140);
  assert.ok(Math.abs(m.bpm - d.bpm) < 0.05, `data.js says ${d.bpm}, the file measures ${m.bpm}`);
  assert.ok(m.beatTrusted, 'the beat is trusted (so the grids are written)');
  assert.deepEqual(d.grids, gridsOf(tm, m.firstBeat), 'the grids are the measured first beat carried to each stage (rerun tools/build-song.mjs)');
  assert.equal(d.firstBeat, d.grids[0].firstBeat);
  assert.equal(d.lastHit, measureBeats(all, SR, 140).lastHit);
  assert.deepEqual(d.sections, sectionsOfTimes(tm));
  /* the proof that the shifting is right: measure each stage of the shipped file ALONE (not through the joined song) and compare with its grid;
     the 15 s stages are long enough to measure (the 14.3 s arms and the 8.7 s finale are not: their half beat can win), a little tolerance for the measurement itself (40 ms) */
  for (const g of d.grids.filter(g => g.t1 - g.t0 >= 14.9)){
    const seg = all.slice(Math.round(g.t0 * SR), Math.round(g.t1 * SR)), one = measureBeats(seg, SR, 140);
    assert.ok(off(one.firstBeat, g.firstBeat - g.t0, per) < 0.04, `${g.stage}: its own first beat ${one.firstBeat.toFixed(3)} against the grid's ${(g.firstBeat - g.t0).toFixed(3)} (mod a beat)`);
  }
  /* the offsets are the countdown plus 3 s a freeze: 10, 13, 16, 19, 22 */
  assert.deepEqual(songStages(tm).map(s => s.offset), [10, 13, 16, 19, 22]);
});
