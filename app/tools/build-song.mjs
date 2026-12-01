/* Builds a game's song for the app (decision 0080), from the plan and the master in docs/songs/:

     cd app && node tools/build-song.mjs pop-party

   Reads  ../docs/songs/<id>.plan.json   (the sections and how long each is: the one source of truth for the song's times)
          ../docs/songs/audio/<id>.mp3   (the 192 kbps master, kept in docs)
   Writes src/audio/songs/<id>.ogg       (Opus 96 kbps stereo, what the app ships; Vite bundles it, Tauri carries it, no network;
                                          made only if missing, or again with --encode)
          src/audio/songs/data.js        (every shipped song's length and section start times, made from the plans: don't edit by hand)
   test/songs.test.mjs checks data.js against the plan files and the mp3 against its declared length.

   THE BEAT GRID. It also MEASURES each song's tempo and where its first beat falls, from the master audio itself (the plan's "120 bpm" is only
   what was asked for): ffmpeg decodes the master to mono PCM, an onset-strength envelope is made by spectral flux (a small FFT, plain JS),
   the tempo is the autocorrelation peak near the planned bpm (refined with a comb), and the phase is where a comb of beats lines up best with
   the onsets. `bpm` and `firstBeat` (seconds) go into data.js beside `secs` and `sections` (and `lastHit`, the second of the last big onset: the ending's final chord); the confidence is printed (the comb's score at the
   best phase against the same comb shifted by half a beat, and against the runner-up phase). No dependencies. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const SONGS = root('src/audio/songs/'), DOCS = root('../docs/songs/');

/* Sections from a plan: a short name (what is in brackets after it is a note for the producer) and where each starts and how long it runs. */
export function sectionsOf(plan){
  let t = 0;
  return plan.sections.map((s) => {
    const secs = s.duration_ms / 1000, out = { name: s.section_name.replace(/\s*\(.*$/, '').trim(), t0: t, secs };
    t += secs;
    return out;
  });
}

/* ---------- the beat grid ---------- */
const SR = 22050, WIN = 1024, HOP = 128;
/* The envelope peaks when the window's edge reaches an onset, before the onset is in the window's middle: measured on made-up click tracks
   (test/build-song.test.mjs), the peak's centre time is 34 ms before the hit. */
const LAG = 0.034;

/* An in-place radix-2 FFT of (re, im), length a power of two. */
export function fft(re, im){
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++){
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j){ let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1){
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len){
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++){
        const a = i + k, b = a + h, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

/* The onset-strength envelopes: for each hop, the summed rise in log-magnitude across the spectrum (spectral flux), less its slow average -
   `env` over 40 Hz to 8 kHz (drums, bass and strums), `low` over 40 to 200 Hz only (the kick and the bass, which sit ON the beat while the
   strums and hi-hats often sit between). env[i] belongs to the time (i * HOP + WIN / 2) / sr, the middle of the window it was measured over. */
export function onsetEnvelope(x, sr = SR){
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1), bins = WIN / 2;
  const win = new Float64Array(WIN).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / WIN));
  const re = new Float64Array(WIN), im = new Float64Array(WIN), prev = new Float64Array(bins), env = new Float64Array(n), low = new Float64Array(n);
  const lo = Math.max(1, Math.round(40 * WIN / sr)), cut = Math.round(200 * WIN / sr), hi = Math.min(bins, Math.round(8000 * WIN / sr));
  for (let f = 0; f < n; f++){
    for (let i = 0; i < WIN; i++){ re[i] = x[f * HOP + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let flux = 0, fl = 0;
    for (let k = lo; k < hi; k++){
      const m = Math.log1p(800 * Math.hypot(re[k], im[k]) / WIN);
      if (f > 0 && m > prev[k]){ flux += m - prev[k]; if (k < cut) fl += m - prev[k]; }
      prev[k] = m;
    }
    env[f] = flux; low[f] = fl;
  }
  return { env: detrend(env, sr), low: detrend(low, sr) };
}
/* less a one-second moving average, never below zero */
function detrend(env, sr){
  const n = env.length, w = Math.round(sr / HOP / 2), out = new Float64Array(n), cum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cum[i + 1] = cum[i] + env[i];
  for (let i = 0; i < n; i++){ const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); out[i] = Math.max(0, env[i] - (cum[b] - cum[a]) / (b - a)); }
  return out;
}

/* Fitting a beat comb to an envelope. A frame position = seconds * rate (rate = envelope frames per second). */
const at = (e, p) => { if (p < 0 || p >= e.length - 1) return 0; const i = p | 0, f = p - i; return e[i] * (1 - f) + e[i + 1] * f; };
/* the comb: the mean envelope under beats at period `per` frames starting at `ph` */
function comb(e, per, ph){
  let s = 0, n = 0;
  for (let p = ph; p < e.length - 1; p += per){ s += at(e, p); n++; }
  return n ? s / n : 0;
}
const wrap = (ph, per) => ((ph % per) + per) % per;

/* The best phase (in frames, 0 to a period) for a comb of period `per`, from `from` to `to` in steps of 0.25 frame */
function bestPhase(e, per, from = 0, to = per){
  let b = { s: -1, ph: from };
  for (let ph = from; ph < to; ph += 0.25){ const s = comb(e, per, wrap(ph, per)); if (s > b.s) b = { s, ph: wrap(ph, per) }; }
  return b;
}

/* Where the first beat falls at a given tempo. The full envelope finds the phase, but strums and hi-hats on the half beats can be as strong
   as the beat itself, so it is only the phase to within a half beat: of the two candidates (the phase and the phase a half beat on) the one
   where the kick and bass band (`low`) is stronger is the beat, and the phase is then tightened on the full envelope around it. */
function phaseOf(m, bpm){
  const per = 60 / bpm * m.rate;
  const a = bestPhase(m.env, per);
  const cands = [a.ph, wrap(a.ph + per / 2, per)];
  const lows = cands.map(p => comb(m.low, per, p));
  const pick = lows[0] >= lows[1] ? 0 : 1;
  const mid = cands[pick], t = bestPhase(m.env, per, mid - per / 8, mid + per / 8);
  const ph = wrap(t.ph, per);
  /* the first beat, as the second nearest to the start (a beat a few ms before it is a small negative number: the song starts just after its first beat) */
  const sec = 60 / bpm, t0 = wrap(ph / m.rate + LAG + sec / 2, sec) - sec / 2;
  return { ph, per, firstBeat: +t0.toFixed(3), lowOn: lows[pick], lowOff: lows[1 - pick] };
}

/* Measures a song from mono samples: { bpm, firstBeat, confidence numbers }. planned = the bpm the plan asked for (searched within 12 percent of it). */
export function measureBeats(x, sr = SR, planned = 120){
  const { env: e, low } = onsetEnvelope(x, sr), rate = sr / HOP;
  /* tempo: the autocorrelation at the beat lag and its multiples, over a fine grid of tempos */
  const acf = (lag) => { let s = 0; const n = e.length - Math.ceil(lag) - 1; for (let i = 0; i < n; i++) s += e[i] * at(e, i + lag); return s / Math.max(1, n); };
  let best = { bpm: planned, v: -1 };
  for (let bpm = planned * 0.88; bpm <= planned * 1.12 + 1e-9; bpm += 0.05){
    const lag = 60 / bpm * rate, v = acf(lag) + 0.5 * acf(lag * 2) + 0.25 * acf(lag * 4);
    if (v > best.v) best = { bpm, v };
  }
  /* then the comb fitted for tempo and phase together, in two passes around that tempo */
  const fit = (bpmA, bpmB, step) => {
    let b = { s: -1 };
    for (let bpm = bpmA; bpm <= bpmB + 1e-9; bpm += step){ const per = 60 / bpm * rate, p = bestPhase(e, per); if (p.s > b.s) b = { s: p.s, bpm }; }
    return b;
  };
  let b = fit(best.bpm - 1, best.bpm + 1, 0.02);
  b = fit(b.bpm - 0.03, b.bpm + 0.03, 0.002);
  const m = { env: e, low, rate }, ph = phaseOf(m, b.bpm), per = ph.per;
  /* confidence: the comb at the chosen phase against the same comb a half beat away (the strongest rival), against the best phase a quarter
     beat or more away, and against the envelope's mean (a comb on nothing scores 1); and the kick band's score on the beat against off it */
  const here = comb(e, per, ph.ph), half = comb(e, per, ph.ph + per / 2);
  let runner = 0;
  for (let q = 0; q < per; q += 0.25){ const d = Math.min(wrap(q - ph.ph, per), wrap(ph.ph - q, per)); if (d >= per / 4) runner = Math.max(runner, comb(e, per, q)); }
  let mean = 0; for (let i = 0; i < e.length; i++) mean += e[i]; mean /= e.length;
  /* the same beat/off-beat call made on its own in each stretch of about 15 seconds: in how many does the kick band choose this phase */
  const chunk = Math.round(15 * rate), agree = [];
  for (let a = 0; a + chunk / 2 < low.length; a += chunk){
    const part = low.subarray(a, Math.min(low.length, a + chunk)), shift = wrap(ph.ph - a, per);
    agree.push(comb(part, per, shift) > comb(part, per, shift + per / 2));
  }
  /* and the tempo: the comb at the measured tempo against the best comb at a tempo 1 percent faster or slower */
  const off1 = Math.max(bestPhase(e, 60 / (b.bpm * 1.01) * rate).s, bestPhase(e, 60 / (b.bpm * 0.99) * rate).s);
  /* the last big hit: the last onset peak in the top 5 percent (the final chord of an ending; a game can land its celebration on it) */
  const top = Float64Array.from(e).sort()[Math.floor(e.length * 0.95)];
  let lastHit = null;
  for (let i = e.length - 2; i > 0; i--) if (e[i] >= top && e[i] >= e[i - 1] && e[i] >= e[i + 1]){ lastHit = +(i / rate + LAG).toFixed(2); break; }
  return { bpm: +b.bpm.toFixed(3), firstBeat: ph.firstBeat, lastHit, chunksAgree: agree.filter(Boolean).length, chunks: agree.length, tempoVsOff1: b.s / (off1 || 1e-9), vsHalfBeat: here / (half || 1e-9), vsRunnerUp: here / (runner || 1e-9), vsMean: here / (mean || 1e-9),
           kickOnVsOff: ph.lowOn / (ph.lowOff || 1e-9), env: e, low, rate };
}

/* The master, decoded by ffmpeg to mono float samples at 22.05 kHz. */
export function decodeMono(file, sr = SR){
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

/* The bpm a plan asked for (a "120 bpm" in its styles), or 120 */
export const plannedBpm = (plan) => { const m = (plan.positive_global_styles || []).join(' ').match(/(\d+(?:\.\d+)?)\s*bpm/i); return m ? +m[1] : 120; };

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const encode = process.argv.includes('--encode');
  const ids = process.argv.slice(2).filter(a => !a.startsWith('--'));
  if (!ids.length){ console.error('usage: node tools/build-song.mjs [--encode] <game-id>...   (--encode: make the .ogg again from the master even if one is there)'); process.exit(2); }
  mkdirSync(SONGS, { recursive: true });
  /* data.js keeps every song already in it, plus the ones named now */
  const data = {};
  const dataFile = SONGS + 'data.js';
  if (existsSync(dataFile)) Object.assign(data, JSON.parse(readFileSync(dataFile, 'utf8').match(/SONG_DATA = (\{[\s\S]*\});\n/)[1]));
  for (const id of ids){
    const plan = JSON.parse(readFileSync(`${DOCS}${id}.plan.json`, 'utf8'));
    const master = `${DOCS}audio/${id}.mp3`;
    if (!existsSync(master)) throw new Error(`no master at ${master}`);
    /* the .ogg is made when it is missing (or with --encode): making it again from the same master gives a different file for nothing */
    if (encode || !existsSync(`${SONGS}${id}.ogg`)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', master, '-c:a', 'libopus', '-b:a', '96k', '-ac', '2', '-map_metadata', '-1', `${SONGS}${id}.ogg`]);
    const sections = sectionsOf(plan);
    const planned = plannedBpm(plan), m = measureBeats(decodeMono(master), SR, planned);
    const off = Math.abs(m.bpm - planned) / planned;
    /* the measured tempo is always the one stored (it is good to about 0.01 bpm, and a tempo that is off by even 0.2 percent drifts a beat in 90 s);
       more than 1 percent from the plan is said out loud */
    const bpm = m.bpm, first = m.firstBeat;
    if (off > 0.01) console.log(`  NOTE: measured ${m.bpm} bpm, ${(off * 100).toFixed(1)}% from the planned ${planned}; using the measured value`);
    data[id] = { secs: sections.reduce((a, s) => a + s.secs, 0), bpm, firstBeat: first, lastHit: m.lastHit, sections };
    console.log(`${id}: ${data[id].secs} s, ${sections.length} sections, starts ${sections.map(s => s.t0).join(' ')}`);
    console.log(`  beat grid: measured ${m.bpm} bpm (planned ${planned}), first beat at ${m.firstBeat} s, last big hit at ${m.lastHit} s`);
    console.log(`  tempo confidence: the comb at ${m.bpm} bpm scores ${m.tempoVsOff1.toFixed(2)}x the best comb 1 percent faster or slower, ${m.vsMean.toFixed(1)}x the envelope's mean`);
    console.log(`  phase confidence: the kick band (40-200 Hz) is ${m.kickOnVsOff.toFixed(1)}x stronger on the beat than half a beat off it, and chooses this phase in ${m.chunksAgree} of ${m.chunks} stretches of 15 s (the full band alone is ambiguous: ${m.vsHalfBeat.toFixed(2)}x the half-beat comb, the strums sit on the half beats)`);
  }
  writeFileSync(dataFile, `/* Generated by tools/build-song.mjs from docs/songs/<id>.plan.json - don't edit by hand.
   Each song's length and its sections (name, start second, length) as the plan lays them out. */
export const SONG_DATA = ${JSON.stringify(data, null, 1)};\n`);
}
