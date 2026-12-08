/* The results stage's sounds (the count-up ticks, the dings, the cymbal, the fanfare or cheer) as a WAV, to LISTEN to them, not only measure them. The real
   ResultsStage clock (60 steps a second) calls the real synthesiser (audio/sound.js) in headless Chromium, into one OfflineAudioContext whose clock is moved
   to each call's time, through the app's master gain and compressor.

     cd app && npx vite --port 5191 --strictPort &       (or any port: DRAW_URL=http://127.0.0.1:PORT/)
     node tools/results-sound-clip.mjs out.wav [team|four] [sound module]

   `team`: a team's one number (Keep It Up). `four`: four players with four different scores. The sound module defaults to /src/audio/sound.js; pass another
   served path (say a copy of an older version) for a "before". */
import { writeFileSync } from 'node:fs';
import { launch, URL as PAGE } from './draw-common.mjs';

async function render({ kind, mod, sr }){
  let now = 0, ac = null;
  window.AudioContext = class extends OfflineAudioContext { constructor(){ super(2, Math.round(12 * sr), sr); ac = this; } get currentTime(){ return now; } };
  window.webkitAudioContext = window.AudioContext;
  const { sfx } = await import(mod + '?clip=' + Math.random());
  const { planFrom, ResultsStage } = await import('/src/games/results-stage.js');
  const kid = (seat, name, value) => ({ seat, name, look: null, color: '#888', value });
  const plan = kind === 'four'
    ? planFrom({ kids: [kid(0, 'A', 14), kid(1, 'B', 22), kid(2, 'C', 9), kid(3, 'D', 31)], winner: 3 })
    : planFrom({ kids: [kid(0, 'A', 0), kid(1, 'B', 0)], total: 48, team: true });
  const lead = 0.25;
  const st = new ResultsStage(plan, { sound: new Proxy({}, { get: (_, k) => (...a) => { now = lead + st.t; return sfx[k]?.(...a); } }) });
  const secs = st.times.buttons + 1.5;
  for (let i = 0; i < secs * 60; i++) st.step(1 / 60);
  const buf = await ac.startRendering(), n = Math.min(buf.length, Math.round((secs + lead + 0.5) * sr));
  const a = buf.getChannelData(0), b = buf.getChannelData(1), out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.round(Math.max(-1, Math.min(1, (a[i] + b[i]) / 2)) * 32767);
  return out;
}

const [file = 'results.wav', kind = 'team', mod = '/src/audio/sound.js'] = process.argv.slice(2);
const SR = 48000, br = await launch(), page = await br.newPage();
await page.goto(PAGE + 'floortest.html');
const pcm = await page.evaluate(render, { kind, mod, sr: SR });
await br.close();
const buf = Buffer.alloc(44 + pcm.length * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + pcm.length * 2, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(pcm.length * 2, 40);
pcm.forEach((v, i) => buf.writeInt16LE(v, 44 + i * 2));
writeFileSync(file, buf);
console.log(`${file}: ${kind}, ${(pcm.length / SR).toFixed(1)} s`);
