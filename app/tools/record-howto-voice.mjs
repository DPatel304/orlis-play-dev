/* Records Cubo saying each game's How to play line (decision 0196), once, with ElevenLabs, into src/assets/cues/howto/<name>.ogg, and writes
   src/audio/howto-voice.js (the line -> its cue id, its file and its length). The app never calls ElevenLabs: the recordings ship in the game.

     node tools/record-howto-voice.mjs          record what's new (a line already recorded is kept as it is)
     node tools/record-howto-voice.mjs --dry    just list what would be recorded
     node tools/record-howto-voice.mjs --redo "Pop the balloons!"   record that line again

   Cubo's voice is the one chosen on 2026-12-01 (docs/songs/voices.md): from Laura, eleven_v3, stability 0.5, then a small pitch lift with the speed kept.
   The key is never read here: the requests go through curl, and the network proxy this runs behind adds it (set ELEVENLABS_API_KEY to send one yourself).
   Needs curl and ffmpeg. A new line: add it to LINES below and run this. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/* every How to play line the Home games say (howOf(inst).text, for one to four children) */
export const LINES = [
  'Pop the balloons!', 'Paddle together!', 'Paddle and lean to steer!', 'Dance!', 'Sweep to the pile!', 'Lift with both hands!',
  'Wipe away the frost!', 'Sweep away the sand!', 'Brush off the snow!', 'Keep it up!', 'Spread your arms!', 'Watch the wheel!', 'Swing the bat!',
  'Lean to catch the apples', 'Lean to catch apples', 'Make the shape!', 'Stomp to go!', 'Run on the spot!', 'Tap the pads on the beat!',
  'Lean to steer!', 'Lean to steer your pencil!', 'Copy the pose!', 'Copy the train!', 'Touch the glowing plugs', 'Help bring Pip home!',
  'Crank your arms!', 'Jump to roll!', 'Lean to go!', 'Bop the bears!', 'Wave to make rain',
  /* (0298: a line for each move; silent until it is recorded: the ElevenLabs credits ran out on 2026-12-30, so run this again when there are some) */
  'Point your flashlight!', 'Duck under the books!', 'Arms out to go!', 'Arms up to ring the bell!', 'Arms up to use it!', 'Arms up!', 'Build a tall tower!', 'Drive over a cube!',
  'Duck under the beams!', 'Duck under the bridge!', 'Duck under the icicles!', 'Duck!', 'Flap! Shoo him!', 'Freeze!', 'Guard? Freeze!',
  'Hands together: move your arm!', 'Hands up and wiggle crabs off!', 'Hold the ball and shoot!', 'Hop for pears!', 'Jump in!',
  'Jump over the rope!', 'Jump the waves!', 'Jump to move your leg!', 'Jump to pump the fuel!', 'Jump!', 'Lean for a breeze!', 'Lean to find home!',
  'Lean, jump and duck to move!', 'Now dance it for the next player!', 'Point, then hand up to tag!', 'Reach for apples!',
  'Reach up and swing!', 'Reach up for the sun!', 'Roll your arms to shoot faster!', 'Scrub off the bubbles!',
  'Squat for berries!', 'Squat, then lift the sand!', 'Sway with the lights!',
  'Sweep the crumbs off the table!', 'Tip them to turn!', 'Turn around, no peeking!', 'Up to climb!', 'Vase slipped? Both jump!', 'Wave to Pip!',
  'Your turn? Watch the dance!', 'Squat to pump up your balloon!', 'Step to the matching ice!', 'Block the balls!', 'Push the clouds away!', 'Punch the pads!', 'Duck under the swing!',
  'Swing to putt!', 'Lean to aim!', 'Swing at the ball!', 'Swing your arm and roll the ball!', 'Lean to bump!', 'Jump on top!'
];

const VOICE = 'FGY2WhTYpPnrIDTdsKH5', MODEL = 'eleven_v3';
const FX = 'asetrate=44100*1.1,aresample=44100,atempo=0.9091,highpass=f=110,lowpass=f=9000';
const DIR = new URL('../src/assets/cues/howto/', import.meta.url), OUT = new URL('../src/audio/howto-voice.js', import.meta.url);
export const fileOf = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function load(){
  if (!existsSync(OUT)) return {};
  const m = readFileSync(OUT, 'utf8').match(/LENGTHS (\{.*\}) \*\//);
  return m ? JSON.parse(m[1]) : {};
}

function record(text, dir){
  const raw = join(dir, 'raw.mp3'), body = join(dir, 'body.json'), out = new URL(fileOf(text) + '.ogg', DIR).pathname;
  writeFileSync(body, JSON.stringify({ text: `[cheerful, excited] ${text}`, model_id: MODEL, voice_settings: { stability: 0.5 } }));
  const key = process.env.ELEVENLABS_API_KEY ? ['-H', `xi-api-key: ${process.env.ELEVENLABS_API_KEY}`] : [];
  const code = execFileSync('curl', ['-sS', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`,
    '-H', 'Content-Type: application/json', ...key, '--data', `@${body}`, '-o', raw, '-w', '%{http_code}']).toString();
  if (code !== '200') throw new Error(`ElevenLabs said ${code} for "${text}": ${readFileSync(raw, 'utf8').slice(0, 300)}`);
  /* the pitch lift, the silence trimmed at both ends, loudness evened (as the other cues), small: mono Opus at 32 kbps */
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-af', `${FX},silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5`,
    '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '32k', out]);
  return Math.round(+execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString().trim() * 100) / 100;
}

function save(secs){
  const keys = Object.keys(secs).sort();
  writeFileSync(OUT, `/* Generated by tools/record-howto-voice.mjs - don't edit by hand.
   Cubo saying each game's How to play line (decision 0196): the exact line -> its cue id, its recording (shipped beside this file, so Vite builds it in) and its length.
   LENGTHS ${JSON.stringify(secs)} */
export const HOWTO_VOICE = {
${keys.map(t => `  ${JSON.stringify(t)}: { id: 'howto-${fileOf(t)}', src: new URL('../assets/cues/howto/${fileOf(t)}.ogg', import.meta.url).href, secs: ${secs[t]} }`).join(',\n')}
};
/* the recording of a line, or null */
export const howtoVoice = (text) => typeof text === 'string' && Object.hasOwn(HOWTO_VOICE, text.trim()) ? HOWTO_VOICE[text.trim()] : null;
`);
}

if (import.meta.url === `file://${process.argv[1]}`){
  mkdirSync(DIR, { recursive: true });
  const have = load(), redo = process.argv.includes('--redo') ? process.argv[process.argv.indexOf('--redo') + 1] : null;
  const keep = Object.fromEntries(Object.entries(have).filter(([t]) => LINES.includes(t) && t !== redo && existsSync(new URL(fileOf(t) + '.ogg', DIR))));
  const todo = LINES.filter(t => !(t in keep));
  console.log(`${LINES.length} lines: ${Object.keys(keep).length} recorded already, ${todo.length} to record`);
  if (process.argv.includes('--dry')){ todo.forEach(t => console.log(' ', t)); process.exit(0); }
  const dir = mkdtempSync(join(tmpdir(), 'howto-'));
  try { for (const [k, t] of todo.entries()){ keep[t] = record(t, dir); console.log(`${k + 1}/${todo.length}  ${keep[t]}s  ${t}`); } }
  finally { save(keep); rmSync(dir, { recursive: true, force: true }); }
}
