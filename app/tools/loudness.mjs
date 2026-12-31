/* Loudness of the shipped audio (decision 0092): integrated loudness (LUFS, EBU R128), loudness range and true peak (dBTP) of every song and recorded cue, with ffmpeg.

     cd app && node tools/loudness.mjs                    print the table
     cd app && node tools/loudness.mjs --write            ...and write src/audio/loudness.json (the checked-in measurement test/loudness.test.mjs reads)
     cd app && node tools/loudness.mjs --measure <file>   one file

     cd app && node tools/loudness.mjs --fix-cues         make every recorded cue land on its target again (from the shipped file itself, so its timing is untouched)

   The targets (0092): every song -14 LUFS integrated with a true peak of at most -1 dBTP. The countdown cues (Cubo, and Cubo with the kids) are -13 LUFS: they play over the
   song turned down to half (DUCK 0.5 in audio/songs.js, -6 dB, so a -14 LUFS song is about -20 LUFS under them), which puts a spoken cue about 7 LU over the music it speaks over - the
   usual margin of speech over a music bed (6 to 10) - while its own peaks stay under -1 dBTP. The launch sting is NOT moved to a loudness: it is one strike with a long ring
   (loudness range 25 LU) that plays alone, with no song under it; its strike already peaks at -1.1 dBTP, and a -14 LUFS sting would need that strike squashed by 6 dB; it only has to stay
   under the -1 dBTP ceiling.
   `measure(file)` and TARGETS are exported for the tests and for tools/build-song.mjs. */
import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync, renameSync } from 'node:fs';
import { songFile, songIds } from './asset-use.mjs';
import { fileURLToPath } from 'node:url';

/* the limiter looks ahead by its attack time and delays the sound by it: that much is cut off the front and given back at the end, so nothing moves in time */
const LIMITER_DELAY = 0.005;
/* the targets: LUFS integrated and the most true peak, each with the tolerance the tests allow (in LU); a cue's own target is by its name (CUE_LUFS) */
export const TARGETS = { songLufs: -14, songTolerance: 1, truePeakMax: -1, cueLufs: -13, cueTolerance: 1, duck: 0.5 };
export const CUE_LUFS = { 'leaf-pile-countdown': TARGETS.cueLufs, 'leaf-pile-countdown-kids': TARGETS.cueLufs };
const CUE_CHANNELS = { 'leaf-pile-countdown': 1, 'leaf-pile-countdown-kids': 2 };
const here = (p) => fileURLToPath(new URL('../' + p, import.meta.url));
export const CUE_DIR = here('src/assets/cues/'), OUT = here('src/audio/loudness.json');

/* is ffmpeg there? (the tests that measure the real files need it; the checked-in table is what they fall back to) */
export const haveFfmpeg = () => { try { return spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).status === 0; } catch { return false; } };

/* { lufs, lra, tp } of any file ffmpeg can read: integrated loudness, loudness range, true peak in dBTP (ffmpeg writes its summary on stderr) */
export function measure(file){
  const r = spawnSync('ffmpeg', ['-nostats', '-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const txt = r.stderr || '', s = txt.slice(txt.lastIndexOf('Summary:'));
  const num = (re) => { const m = s.match(re); return m ? +m[1] : null; };
  return { lufs: num(/I:\s+(-?[\d.]+) LUFS/), lra: num(/LRA:\s+(-?[\d.]+) LU/), tp: num(/True peak:[\s\S]*?Peak:\s+(-?[\d.]+) dBFS/) };
}

/* Make `output` (an Opus .ogg) from `input` so that it lands on `lufs` integrated with a true peak of at most `tpMax`. A gain, then a look-ahead peak limiter (it only works where the
   gain would push a peak over), then the Opus encode; the result is MEASURED and the gain and the limit are corrected until it is within `tol` LU of the target and under the
   ceiling (Opus adds a little overshoot of its own, so the limit is aimed under the ceiling and moved by what was measured). Nothing in the audio moves in time: a gain and a
   limiter that looks ahead and gives the delay back; the length is the encoder's, as before. `channels`/`bitrate`: how it is encoded ('64k' stereo for a song). Returns the final measure. */
export function normalise(input, output, { lufs = TARGETS.songLufs, tpMax = TARGETS.truePeakMax, tol = 0.1, channels = 2, bitrate = '64k', log = null } = {}){
  const src = measure(input);
  let gain = lufs - src.lufs, ceil = tpMax - 0.6, got = null;
  for (let pass = 0; pass < 10; pass++){
    const chain = `volume=${gain.toFixed(3)}dB,alimiter=limit=${Math.pow(10, ceil / 20).toFixed(5)}:attack=5:release=60:level=false,atrim=start=${LIMITER_DELAY},asetpts=PTS-STARTPTS,apad=pad_dur=${LIMITER_DELAY}`;
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-af', chain, '-c:a', 'libopus', '-b:a', bitrate, '-vbr', 'constrained', '-ac', String(channels), '-map_metadata', '-1', output], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error('ffmpeg failed: ' + r.stderr);
    got = measure(output);
    if (log) log(`    pass ${pass + 1}: gain ${gain.toFixed(2)} dB, limit ${ceil.toFixed(2)} dBFS -> ${got.lufs} LUFS, ${got.tp} dBTP`);
    const dl = lufs - got.lufs, over = got.tp - (tpMax - 0.1);      /* (the measure has one decimal: aim a tenth under the ceiling so it is under it for certain) */
    if (Math.abs(dl) <= tol && over <= 0) break;
    if (over > 0) ceil -= over + 0.05;               /* too hot at the top: limit lower */
    gain += dl;                                      /* and move the loudness by what is still missing */
  }
  return got;
}

export const idsIn =(dir) => readdirSync(dir).filter(f => f.endsWith('.ogg')).map(f => f.replace(/\.ogg$/, '')).sort();

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const a = process.argv.slice(2);
  if (a[0] === '--measure'){ console.log(JSON.stringify(measure(a[1]))); process.exit(0); }
  if (a[0] === '--fix-cues'){
    /* each cue is made again from its own shipped file (a decode, a gain and a look-ahead limiter that gives its delay back, the encode): its timing (the words of the countdown, the
       strike of the sting) cannot move. The original is kept beside it until the new one is measured. */
    for (const id of Object.keys(CUE_LUFS)){
      const f = `${CUE_DIR}${id}.ogg`, tmp = `${CUE_DIR}${id}.new.ogg`;
      const before = measure(f), r = normalise(f, tmp, { lufs: CUE_LUFS[id], channels: CUE_CHANNELS[id] || 2, bitrate: '64k', log: (m) => console.log(m) });
      renameSync(tmp, f); console.log(`${id}: ${before.lufs} LUFS ${before.tp} dBTP -> ${r.lufs} LUFS ${r.tp} dBTP`);
    }
    process.exit(0);
  }
  const table = { targets: TARGETS, songs: {}, cues: {} };
  for (const id of songIds()) table.songs[id] = measure(songFile(id));
  for (const id of idsIn(CUE_DIR)) table.cues[id] = measure(`${CUE_DIR}${id}.ogg`);
  const row = (k, m) => console.log(`${k.padEnd(36)} ${String(m.lufs).padStart(7)} LUFS   LRA ${String(m.lra).padStart(5)} LU   true peak ${String(m.tp).padStart(6)} dBTP`);
  for (const [k, m] of Object.entries(table.songs)) row('song  ' + k, m);
  for (const [k, m] of Object.entries(table.cues)) row('cue   ' + k, m);
  if (a.includes('--write')){ writeFileSync(OUT, JSON.stringify(table, null, 1) + '\n'); console.log('wrote', OUT); }
}
