/* Builds a game's song for the app (decision 0080), from the plan and the master in docs/songs/:

     cd app && node tools/build-song.mjs pop-party

   Reads  ../docs/songs/<id>.plan.json   (the sections and how long each is: the one source of truth for the song's times)
          ../docs/songs/audio/<id>.mp3   (the 192 kbps master, kept in docs)
   Writes src/audio/songs/<id>.ogg       (Opus 96 kbps stereo at -14 LUFS with a true peak of at most -1 dBTP, decision 0092; what the app ships; Vite bundles it, Tauri carries it, no network;
                                          made only if missing, or again with --encode)
          src/audio/songs/data.js        (every shipped song's length and section start times, made from the plans: don't edit by hand)
   test/songs.test.mjs checks data.js against the plan files and the mp3 against its declared length.

   A SONG WITH ITS OWN STAGE TIMES (Rocket Race, decision 0085: Cubo's countdown in front and a freeze cut in after each spurt). When
   ../docs/songs/<id>.times.json is there, the sections are ITS stages (name, from, to: seconds of the shipped file) instead of the plan's,
   and the length is the last stage's end. The plan then describes only the inner generated song (it still gives the planned bpm). The beat
   grid is measured on the song as it is in the shipped file with the countdown and the freezes cut out and the song stages joined (so it is
   the master's own audio, as shipped) and carried back to the file stage by stage: in a song stage the file's time is the song's own time plus
   the countdown plus the freezes passed (freezeSecs each), so data.js gets `grids: [{ stage, t0, t1, firstBeat }]`, one per song stage, each a
   grid beat.js can use as it is (bpm from the entry, firstBeat in the file's time). During a countdown or a freeze there is no grid (the music is
   not playing). When that beat is not trusted, no `grids` are written and a game leaves its beat effects off.

   THE BEAT GRID. It also MEASURES each song's tempo and where its first beat falls, from the master audio itself (the plan's "120 bpm" is only
   what was asked for): ffmpeg decodes the master to mono PCM, an onset-strength envelope is made by spectral flux (a small FFT, plain JS),
   the tempo is the autocorrelation peak near the planned bpm (refined with a comb), and the phase is where a comb of beats lines up best with
   the onsets. `bpm` and `firstBeat` (seconds) go into data.js beside `secs` and `sections` (and `lastHit`, the second of the last big onset: the ending's final chord); the confidence is printed (the comb's score at the
   best phase against the same comb shifted by half a beat, and against the runner-up phase). No dependencies. */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalise, TARGETS } from './loudness.mjs';

const root = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
const SONGS = root('src/audio/songs/'), DOCS = root('../docs/songs/');

/* Sections from a plan: a short name (what is in brackets after it is a note for the producer) and where each starts and how long it runs. */
export function sectionsOf(plan){
  let t = 0;
  /* a song made from a prompt (no composition plan, no lyrics: Sky Painter's, 0084) has no sections: the game does not follow it */
  return (plan.sections || []).map((s) => {
    const secs = s.duration_ms / 1000, out = { name: s.section_name.replace(/\s*\(.*$/, '').trim(), t0: t, secs };
    t += secs;
    return out;
  });
}

/* Sections from a times file (docs/songs/<id>.times.json): the stages as they are in the shipped file. */
export function sectionsOfTimes(times){
  return times.stages.map((s) => ({ name: s.name, t0: s.from, secs: +(s.to - s.from).toFixed(3) }));
}
/* The song stages of a times file (not the countdown or a freeze) with how far the file's clock is ahead of the inner song's in each:
   offset = from - (where that stage starts in the inner song); the inner song's own times are the songCuts. */
export function songStages(times){
  const song = times.stages.filter((s) => s.name !== 'countdown' && s.name !== 'freeze');
  return song.map((s, k) => ({ stage: s.name, t0: s.from, t1: s.to, inner0: k ? times.songCuts[k - 1] : 0, offset: +(s.from - (k ? times.songCuts[k - 1] : 0)).toFixed(3) }));
}
/* The song as it is in the shipped file, its song stages joined end to end (no countdown, no freezes): mono samples at sr */
export function songOnly(x, times, sr = 22050){
  const parts = songStages(times).map((s) => x.slice(Math.round(s.t0 * sr), Math.round(s.t1 * sr)));
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0;
  for (const p of parts){ out.set(p, o); o += p.length; }
  return out;
}
/* The per-stage beat grids of the shipped file, from the inner song's first beat (seconds into the inner song) */
export function gridsOf(times, innerFirstBeat){
  return songStages(times).map((s) => ({ stage: s.stage, t0: s.t0, t1: s.t1, firstBeat: +(innerFirstBeat + s.offset).toFixed(3) }));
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
   strums and hi-hats often sit between), `snare` over 1 to 4 kHz (the snare and clap, the strum and the sung syllables: a second, independent
   witness for songs whose kick is light or whose bass plays eighth notes). env[i] belongs to the time (i * HOP + WIN / 2) / sr, the middle of the window it was measured over. */
export function onsetEnvelope(x, sr = SR){
  const n = Math.max(0, Math.floor((x.length - WIN) / HOP) + 1), bins = WIN / 2;
  const win = new Float64Array(WIN).map((_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / WIN));
  const re = new Float64Array(WIN), im = new Float64Array(WIN), prev = new Float64Array(bins), env = new Float64Array(n), low = new Float64Array(n), snare = new Float64Array(n);
  const lo = Math.max(1, Math.round(40 * WIN / sr)), cut = Math.round(200 * WIN / sr), hi = Math.min(bins, Math.round(8000 * WIN / sr));
  const s0 = Math.round(1000 * WIN / sr), s1 = Math.round(4000 * WIN / sr);
  for (let f = 0; f < n; f++){
    for (let i = 0; i < WIN; i++){ re[i] = x[f * HOP + i] * win[i]; im[i] = 0; }
    fft(re, im);
    let flux = 0, fl = 0, fs = 0;
    for (let k = lo; k < hi; k++){
      const m = Math.log1p(800 * Math.hypot(re[k], im[k]) / WIN);
      if (f > 0 && m > prev[k]){ flux += m - prev[k]; if (k < cut) fl += m - prev[k]; if (k >= s0 && k < s1) fs += m - prev[k]; }
      prev[k] = m;
    }
    env[f] = flux; low[f] = fl; snare[f] = fs;
  }
  return { env: detrend(env, sr), low: detrend(low, sr), snare: detrend(snare, sr) };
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

/* BEAT OR HALF BEAT? The full envelope finds the phase only to within a half beat (strums, hi-hats and eighth-note bass can be as strong as the
   beat), so witnesses decide which of the two candidates is the beat.
   The KICK band (`low`, 40-200 Hz) is the first witness and makes its call in every stretch of about 15 s (STRETCH) as a paired test over the
   stretch's beats: at each beat, the band's strength there minus its strength half a beat on; t = mean / (sd / sqrt(beats)). A stretch where
   |t| < T_DECIDE, or whose mean difference is under EFFECT (0.1) of a big hit's strength (the band's top 3 percent level: a few stray
   hits in a near-silent stretch can be perfectly one-sided and mean nothing), ABSTAINS (the kick drops out, the bass plays eighths, the section is breezy): it is not a vote either way. The kick is a
   consistent witness when at least N_DECIDE stretches decide and NONE of the deciding ones disagrees. If it is, its call stands (trusted when
   it says "beat"; a song with off-beat hats may well have a backbeat band that says the opposite, the kick outranks it).
   Where the kick is not a consistent witness (a light kick, bass on every eighth) the call needs TWO independent witnesses that agree: the
   BACKBEAT band (`snare`, 1-4 kHz: snare, clap, strum, syllables) is a consistent witness in the same way, and the loudest onsets of the full
   band (the top 3 percent of its peaks) fall near the beat at least TOP_RATIO times as often as near the half beat. Anything else (no
   consistent witness, or witnesses that disagree) is ambiguous and not trusted.
   T_DECIDE 1.65 is the one-sided 5 percent level; N_DECIDE 4 is two thirds of the six stretches of a 90 s song. */
export const STRETCH = 15, T_DECIDE = 1.65, N_DECIDE = 4, MIN_BEATS = 8, TOP_RATIO = 1.15, TOP_MIN = 100, EFFECT = 0.1;
const peak5 = (e, p) => { let s = 0; for (let d = -2; d <= 2; d++) s += at(e, p + d); return s / 5; };
/* the paired t of beat against half beat in each stretch (a number per stretch; 0 where there are too few beats or no difference at all) */
export function stretchEvidence(e, ph, per, rate){
  const out = [], chunk = Math.round(STRETCH * rate), scale = Float64Array.from(e).sort()[Math.floor(e.length * 0.97)];
  for (let a = 0; a + chunk / 2 < e.length; a += chunk){
    const d = [];
    for (let k = Math.ceil((a - ph) / per); ; k++){
      const p = ph + k * per; if (p >= a + chunk || p + per > e.length - 3) break;
      if (p >= 2) d.push(peak5(e, p) - peak5(e, p + per / 2));
    }
    if (d.length < MIN_BEATS){ out.push(0); continue; }
    const mean = d.reduce((s, v) => s + v, 0) / d.length, sd = Math.sqrt(d.reduce((s, v) => s + (v - mean) ** 2, 0) / (d.length - 1));
    out.push(sd > 1e-12 && Math.abs(mean) >= EFFECT * scale ? mean / (sd / Math.sqrt(d.length)) : 0);
  }
  return out;
}
/* what one band says: how many stretches decide for the beat, how many against it, and whether it is a consistent witness (call 1 or -1; 0 if not) */
export function bandCall(ts){
  const yes = ts.filter(t => t >= T_DECIDE).length, no = ts.filter(t => t <= -T_DECIDE).length;
  return { ts, yes, no, abstain: ts.length - yes - no, call: Math.max(yes, no) >= N_DECIDE && Math.min(yes, no) === 0 ? (yes > no ? 1 : -1) : 0 };
}
/* the loudest onsets of an envelope (its top 3 percent of peaks): how many fall within an eighth of a beat of the grid, how many within an eighth of a half beat */
export function topOnsets(e, ph, per){
  const top = Float64Array.from(e).sort()[Math.floor(e.length * 0.97)];
  let on = 0, half = 0;
  for (let i = 1; i < e.length - 1; i++) if (e[i] >= top && e[i] >= e[i - 1] && e[i] >= e[i + 1]){
    const f = wrap(i - ph, per) / per;
    if (Math.min(f, 1 - f) < 1 / 8) on++; else if (Math.abs(f - 0.5) < 1 / 8) half++;
  }
  return { on, half, call: on + half >= TOP_MIN ? (on >= TOP_RATIO * half ? 1 : half >= TOP_RATIO * on ? -1 : 0) : 0 };
}
/* the call over the witnesses ({ kick, backbeat } bandCalls and top = topOnsets): 1 = the beat is trusted, -1 = the grid is trusted to be a half beat off, 0 = ambiguous */
export function verdict({ kick, backbeat, top }){
  if (kick.call) return kick.call;
  return backbeat.call && backbeat.call === top.call ? backbeat.call : 0;
}

/* Where the first beat falls at a given tempo: the candidate (the full envelope's phase, or a half beat on) that the witnesses call the beat;
   when they are ambiguous the kick band's overall comb picks (and the measurement is not trusted). The phase is then tightened on the full
   envelope around it. */
function witnesses(m, ph, per){
  return { kick: bandCall(stretchEvidence(m.low, ph, per, m.rate)), backbeat: bandCall(stretchEvidence(m.snare, ph, per, m.rate)), top: topOnsets(m.env, ph, per) };
}
function phaseOf(m, bpm){
  const per = 60 / bpm * m.rate;
  const a = bestPhase(m.env, per);
  const cands = [a.ph, wrap(a.ph + per / 2, per)];
  const lows = cands.map(p => comb(m.low, per, p));
  const first = verdict(witnesses(m, a.ph, per));
  const pick = first ? (first > 0 ? 0 : 1) : (lows[0] >= lows[1] ? 0 : 1);
  const mid = cands[pick], t = bestPhase(m.env, per, mid - per / 8, mid + per / 8);
  const ph = wrap(t.ph, per), w = witnesses(m, ph, per);
  /* the first beat, as the second nearest to the start (a beat a few ms before it is a small negative number: the song starts just after its first beat) */
  const sec = 60 / bpm, t0 = wrap(ph / m.rate + LAG + sec / 2, sec) - sec / 2;
  return { ph, per, firstBeat: +t0.toFixed(3), lowOn: lows[pick], lowOff: lows[1 - pick], bands: w, trusted: verdict(w) === 1 };
}

/* Measures a song from mono samples: { bpm, firstBeat, confidence numbers }. planned = the bpm the plan asked for (searched within 12 percent of it). */
export function measureBeats(x, sr = SR, planned = 120){
  const { env: e, low, snare } = onsetEnvelope(x, sr), rate = sr / HOP;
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
  const m = { env: e, low, snare, rate }, ph = phaseOf(m, b.bpm), per = ph.per;
  /* confidence: the comb at the chosen phase against the same comb a half beat away (the strongest rival), against the best phase a quarter
     beat or more away, and against the envelope's mean (a comb on nothing scores 1); and the kick band's score on the beat against off it */
  const here = comb(e, per, ph.ph), half = comb(e, per, ph.ph + per / 2);
  let runner = 0;
  for (let q = 0; q < per; q += 0.25){ const d = Math.min(wrap(q - ph.ph, per), wrap(ph.ph - q, per)); if (d >= per / 4) runner = Math.max(runner, comb(e, per, q)); }
  let mean = 0; for (let i = 0; i < e.length; i++) mean += e[i]; mean /= e.length;
  /* and the tempo: the comb at the measured tempo against the best comb at a tempo 1 percent faster or slower */
  const off1 = Math.max(bestPhase(e, 60 / (b.bpm * 1.01) * rate).s, bestPhase(e, 60 / (b.bpm * 0.99) * rate).s);
  /* the last big hit: the last onset peak in the top 5 percent (the final chord of an ending; a game can land its celebration on it) */
  const top = Float64Array.from(e).sort()[Math.floor(e.length * 0.95)];
  let lastHit = null;
  for (let i = e.length - 2; i > 0; i--) if (e[i] >= top && e[i] >= e[i - 1] && e[i] >= e[i + 1]){ lastHit = +(i / rate + LAG).toFixed(2); break; }
  return { bpm: +b.bpm.toFixed(3), firstBeat: ph.firstBeat, lastHit, bands: ph.bands, beatTrusted: ph.trusted, tempoVsOff1: b.s / (off1 || 1e-9), vsHalfBeat: here / (half || 1e-9), vsRunnerUp: here / (runner || 1e-9), vsMean: here / (mean || 1e-9),
           kickOnVsOff: ph.lowOn / (ph.lowOff || 1e-9), env: e, low, rate };
}

/* The master, decoded by ffmpeg to mono float samples at 22.05 kHz. */
export function decodeMono(file, sr = SR){
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

/* A plan's length in seconds: its sections' total, or music_length_ms for a song with no sections */
export const secsOf = (plan) => plan.sections ? plan.sections.reduce((a, s) => a + s.duration_ms, 0) / 1000 : plan.music_length_ms / 1000;

/* The bpm a plan asked for (a "120 bpm" in its styles or its prompt), or 120 */
export const plannedBpm = (plan) => { const m = [...(plan.positive_global_styles || []), plan.prompt || ''].join(' ').match(/(\d+(?:\.\d+)?)\s*bpm/i); return m ? +m[1] : 120; };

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
    /* 0092: every song lands on -14 LUFS integrated with a true peak of at most -1 dBTP (tools/loudness.mjs: a gain, a limiter that gives its delay back so nothing moves in time,
       the same Opus settings as before - 96 kbps, constrained VBR, stereo - and the result measured and corrected) */
    if (encode || !existsSync(`${SONGS}${id}.ogg`)){
      const r = normalise(master, `${SONGS}${id}.ogg`, { log: (m) => console.log(m) });
      console.log(`  loudness: ${r.lufs} LUFS, true peak ${r.tp} dBTP (target ${TARGETS.songLufs} LUFS, at most ${TARGETS.truePeakMax} dBTP)`);
    }
    const timesFile = `${DOCS}${id}.times.json`, times = existsSync(timesFile) ? JSON.parse(readFileSync(timesFile, 'utf8')) : null;
    const sections = times ? sectionsOfTimes(times) : sectionsOf(plan);
    /* a song with stage times: its grid is measured on the song stages joined (above); the last big hit on the whole file */
    const planned = plannedBpm(plan), all = decodeMono(master), whole = times ? measureBeats(all, SR, planned) : null, m = times ? measureBeats(songOnly(all, times, SR), SR, planned) : measureBeats(all, SR, planned);
    const off = Math.abs(m.bpm - planned) / planned;
    /* the measured tempo is always the one stored (it is good to about 0.01 bpm, and a tempo that is off by even 0.2 percent drifts a beat in 90 s);
       more than 1 percent from the plan is said out loud */
    const bpm = m.bpm;
    if (off > 0.01) console.log(`  NOTE: measured ${m.bpm} bpm, ${(off * 100).toFixed(1)}% from the planned ${planned}; using the measured value`);
    if (times){
      const grids = m.beatTrusted ? gridsOf(times, m.firstBeat) : null;
      data[id] = { secs: times.stages.at(-1).to, bpm, firstBeat: grids ? grids[0].firstBeat : m.firstBeat, lastHit: whole.lastHit, sections, ...(grids ? { grids } : {}) };
      if (!grids) console.log('  WARNING: the beat is not trusted: no per-stage grids written, so a game keeps its beat effects off');
    } else data[id] = { secs: secsOf(plan), bpm, firstBeat: m.firstBeat, lastHit: m.lastHit, sections };
    console.log(`${id}: ${data[id].secs} s, ${sections.length} sections, starts ${sections.map(s => s.t0).join(' ')}`);
    console.log(`  beat grid: measured ${m.bpm} bpm (planned ${planned}), first beat at ${m.firstBeat} s${times ? ' of the song stages joined' : ''}, last big hit at ${times ? whole.lastHit : m.lastHit} s`);
    console.log(`  tempo confidence: the comb at ${m.bpm} bpm scores ${m.tempoVsOff1.toFixed(2)}x the best comb 1 percent faster or slower, ${m.vsMean.toFixed(1)}x the envelope's mean`);
    const say = (b) => `${b.yes} for the beat, ${b.no} for the half beat, ${b.abstain} abstain (t ${b.ts.map(t => t.toFixed(1)).join(' ')})${b.call ? '' : ' - not a consistent witness'}`;
    console.log(`  beat or half beat (${STRETCH} s stretches; a stretch decides at |t| >= ${T_DECIDE}; a witness needs ${N_DECIDE} deciding and none against): ${m.beatTrusted ? 'TRUSTED' : 'NOT TRUSTED'}`);
    console.log(`    kick band 40-200 Hz:   ${say(m.bands.kick)}`);
    console.log(`    backbeat band 1-4 kHz: ${say(m.bands.backbeat)}`);
    console.log(`    loudest onsets: ${m.bands.top.on} near the beat, ${m.bands.top.half} near the half beat (need ${TOP_RATIO}x one way, ${TOP_MIN}+ in all)`);
    console.log(`    (the kick band decides alone; where it abstains the backbeat band and the loudest onsets must both agree. The full band alone is ambiguous: ${m.vsHalfBeat.toFixed(2)}x the half-beat comb; the kick band overall is ${m.kickOnVsOff.toFixed(1)}x stronger on the beat than half a beat off it)`);
    if (!m.beatTrusted) console.log('  WARNING: the beat grid is not trusted for this song: check its first beat by ear before shipping');
  }
  writeFileSync(dataFile, `/* Generated by tools/build-song.mjs from docs/songs/<id>.plan.json - don't edit by hand.
   Each song's length and its sections (name, start second, length) as the plan lays them out. */
export const SONG_DATA = ${JSON.stringify(data, null, 1)};\n`);
}
