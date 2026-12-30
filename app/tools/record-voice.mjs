/* Records Last Known Position's lines (and Cubo's Board Game's "Pink's turn!") with ElevenLabs, once, into
   src/audio/voice-lines.js and src/assets/voice/<file>.mp3 - which ship in the game, so the laptop never
   calls ElevenLabs and never needs the key.

     node tools/record-voice.mjs          record what's new or changed
     node tools/record-voice.mjs --dry    just list what would be recorded
     node tools/record-voice.mjs --prune  drop recordings of lines no longer said

   To hear a line said again, take it out of voice-lines.js first.

   The key is never read here: the requests go through curl, and the
   network proxy this runs behind adds it (set ELEVENLABS_API_KEY to send
   one yourself). Lines already recorded are kept as they are; lines no
   longer in the game are dropped. Needs curl and ffmpeg. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync, copyFileSync, readdirSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { storyLines } from './voice-script.mjs';

const OUT = new URL('../src/audio/voice-lines.js', import.meta.url), CLIPS = new URL('../src/assets/voice/', import.meta.url);
/* a line's file name: from its words, so it stays the same while the line does */
const fileOf = (text) => createHash('sha1').update(text).digest('hex').slice(0, 10);
const MODEL = 'eleven_v3';
/* Who sounds like what: Nova, River (calm, friendly; picked by the owner, 0254); the robots, Brian,
   pitched down and given a metallic ring afterwards (ffmpeg). */
export const CAST = {
  nova: { voice: 'SAz9YHcvj6GT2YYXdXww', stability: 0.5 },
  robot: { voice: 'nPczCjzI2devNBz1zQrb', stability: 1.0,
    fx: 'asetrate=44100*0.82,aresample=44100,aecho=0.8:0.6:12|24:0.4|0.3,tremolo=f=55:d=0.35,highpass=f=120,volume=1.3' }
};

/* How she says it: a delivery note for the model, never part of the line. */
const NOTES = {
  ...Object.fromEntries(['Blue', 'Green', 'Yellow', 'Pink', 'Purple'].map(n => [`${n}'s turn!`, '[excited, cheerful, announcing]'])),
  'Crew! Are you okay? Give me a wiggle!': '[concerned, warm]', 'Oh no, the Star Core is gone! The ship can\'t fly without it.': '[worried]', 'See that blue glow? That\'s it! Let\'s go!': '[excited]',
  'Ahh, healing water. Give yourself a hug!': '[relaxed, warmly]', 'What was that?': '[surprised, curious]', 'Those footprints are huge! Lean around the trees!': '[amazed]',
  'Everyone, get ready. JUMP!': '[building excitement]', 'Shh. Tiptoe, and freeze if she looks.': '[whispers]', 'The hill is moving! Run!': '[surprised, excited]', 'That was her wing! And she\'s still asleep.': '[amazed, laughing softly]',
  'You found it! Lift it together!': '[excited]', 'Uh-oh. Look who woke up. I think she wants to help!': '[surprised, then warmly]', 'Sit down and enjoy the ride. Let\'s call her Zubu!': '[relaxed, warmly]',
  'Three, two, one, JUMP!': '[slow countdown, building excitement]', 'Bye, Zubu!': '[warmly]', 'Crew, welcome home.': '[warmly, proud]'
};
const delivery = (text, who) => who === 'robot' ? '[robotic, flat monotone]' : NOTES[text] || '[cheerfully]';
/* (the robots, with pauses between their words) */
const said = (text, who) => `${delivery(text, who)} ${who === 'robot' ? text.replace(/\. /g, '. ... ') : text}`;

function load(){
  if (!existsSync(OUT)) return {};
  const m = readFileSync(OUT, 'utf8').match(/export const LINES = (\{[^]*\});/);
  return m ? JSON.parse(m[1]) : {};
}

function record(text, who, dir){
  const c = CAST[who], raw = join(dir, 'raw.mp3'), out = join(dir, 'out.mp3'), body = join(dir, 'body.json');
  writeFileSync(body, JSON.stringify({ text: said(text, who), model_id: MODEL, voice_settings: { stability: c.stability } }));
  const key = process.env.ELEVENLABS_API_KEY ? ['-H', `xi-api-key: ${process.env.ELEVENLABS_API_KEY}`] : [];
  const code = execFileSync('curl', ['-sS', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${c.voice}?output_format=mp3_44100_64`,
    '-H', 'Content-Type: application/json', ...key, '--data', `@${body}`, '-o', raw, '-w', '%{http_code}']).toString();
  if (code !== '200') throw new Error(`ElevenLabs said ${code} for "${text}": ${readFileSync(raw, 'utf8').slice(0, 300)}`);
  /* every line as loud as the next; and small: mono, 22 kHz, 32 kbps - plenty for a voice on the radio */
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-af', [c.fx, 'loudnorm=I=-17:TP=-2'].filter(Boolean).join(','), '-ac', '1', '-ar', '22050', '-b:a', '32k', out]);
  const secs = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]).toString().trim();
  const file = fileOf(text); mkdirSync(CLIPS, { recursive: true }); copyFileSync(out, new URL(file + '.mp3', CLIPS));
  return { who, secs: Math.round(secs * 100) / 100, file };
}

function save(all){
  const sorted = Object.fromEntries(Object.keys(all).sort().map(k => [k, all[k]]));
  writeFileSync(OUT, `/* Generated by tools/record-voice.mjs - don't edit by hand.
   Last Known Position's and Cubo's Board Game's lines, recorded with ElevenLabs (${MODEL}):
   the exact line -> who says it, how long it is (seconds), and its recording (src/assets/voice/<file>.mp3). */
export const LINES = ${JSON.stringify(sorted, null, 0).replace(/,"(?=[^"]*":\{)/g, ',\n"')};
`);
  /* (and the recordings of lines no longer said go too) */
  const used = new Set(Object.values(all).map(r => r.file + '.mp3'));
  if (existsSync(CLIPS)) for (const f of readdirSync(CLIPS)) if (!used.has(f)) rmSync(new URL(f, CLIPS));
}

if (import.meta.url === `file://${process.argv[1]}`){
  const want = storyLines(), have = load(), dry = process.argv.includes('--dry');
  const keep = {}, todo = [];
  for (const { who, text } of want) (have[text] && have[text].who === who ? (keep[text] = have[text]) : todo.push({ who, text }));
  console.log(`${want.length} lines: ${Object.keys(keep).length} recorded already, ${todo.length} to record (${todo.reduce((n, l) => n + l.text.length, 0)} characters)`);
  if (dry){ todo.forEach(l => console.log(' ', l.who, delivery(l.text, l.who), l.text)); process.exit(0); }
  /* --prune: just drop the recordings of lines no longer in the game */
  if (process.argv.includes('--prune')){ save(keep); console.log('kept', Object.keys(keep).length); process.exit(0); }
  const dir = mkdtempSync(join(tmpdir(), 'voice-'));
  try {
    for (const [k, l] of todo.entries()){
      keep[l.text] = record(l.text, l.who, dir);
      console.log(`${k + 1}/${todo.length}  ${keep[l.text].secs}s  ${l.text}`);
      if (k % 10 === 9) save(keep);
    }
  } finally { save(keep); rmSync(dir, { recursive: true, force: true }); }
}
