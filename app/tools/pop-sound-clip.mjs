/* Pop Party's pop sound as a WAV, to LISTEN to it, not only measure it: the real synthesiser (audio/sound.js, or a prototype copy) in headless Chromium,
   into one OfflineAudioContext whose clock is moved to each call's time, through the app's master gain and compressor. The calls are the game's own
   (sfx.pop(size, combo - 1), and sfx.combo at a streak of 5 and 10, as games/pop-party.js makes them) on a fixed, seeded script, so every version plays
   exactly the same pops: three single pops (big, middling, small), one child's streak of twelve, then four children popping at once for six seconds.

     cd app && npx vite --port 5191 --strictPort &       (or any port: DRAW_URL=http://127.0.0.1:PORT/)
     node tools/pop-sound-clip.mjs out.wav [sound module]

   The sound module defaults to /src/audio/sound.js; pass another served path (say a prototype copy) to compare. Lay the song under it with ffmpeg. */
import { writeFileSync } from 'node:fs';
import { launch, URL as PAGE } from './draw-common.mjs';

/* the script: [time, size 0..1, combo index] (combo index = the streak so far - 1, the game's `c - 1`) */
function script(){
  let a = 7; const rnd = () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; };
  const s = [[0.5, 0.9, 0], [1.6, 0.4, 0], [2.6, 0.05, 0]];
  for (let i = 0; i < 12; i++) s.push([3.6 + i * 0.3, rnd(), i]);
  for (let p = 0; p < 4; p++){ let t = 8 + rnd() * 0.4, c = 0; while (t < 14){ s.push([t, rnd(), c]); const gap = 0.25 + rnd() * 0.45; c = gap > 0.65 ? 0 : c + 1; t += gap; } }
  return s.sort((x, y) => x[0] - y[0]);
}

async function render({ mod, sr, pops, secs }){
  let now = 0, ac = null;
  window.AudioContext = class extends OfflineAudioContext { constructor(){ super(2, Math.round(secs * sr), sr); ac = this; } get currentTime(){ return now; } };
  window.webkitAudioContext = window.AudioContext;
  const { sfx } = await import(mod + '?clip=' + Math.random());
  for (const [t, size, k] of pops){
    now = t; sfx.pop(size, k);
    if (k === 4) sfx.combo(1); else if (k === 9) sfx.combo(2);
  }
  const buf = await ac.startRendering();
  const a = buf.getChannelData(0), b = buf.getChannelData(1), out = new Array(buf.length);
  for (let i = 0; i < buf.length; i++) out[i] = Math.round(Math.max(-1, Math.min(1, (a[i] + b[i]) / 2)) * 32767);
  return out;
}

const [file = 'pops.wav', mod = '/src/audio/sound.js'] = process.argv.slice(2);
const SR = 48000, br = await launch(), page = await br.newPage();
await page.goto(PAGE + 'floortest.html');
const pops = script();
const pcm = await page.evaluate(render, { mod, sr: SR, pops, secs: 15 });
await br.close();
const buf = Buffer.alloc(44 + pcm.length * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + pcm.length * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(pcm.length * 2, 40);
pcm.forEach((v, i) => buf.writeInt16LE(v, 44 + i * 2));
writeFileSync(file, buf);
console.log(`${file}: ${pops.length} pops, ${(pcm.length / SR).toFixed(1)} s`);
