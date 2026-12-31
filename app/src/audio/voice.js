/* Spoken lines: ONLY recorded ones (voice-lines.js and src/assets/voice/, made once with ElevenLabs by tools/record-voice.mjs and shipped in the game).

   The computer's own text-to-speech (the browser's speech synthesis, Windows' voices) is NEVER used anywhere in Orlis (owner,
   2026-12-01: "completely removed from Orlis entirely"). A line with no recording is simply not spoken: the game still shows its
   words and times its scenes with lineTime(). Only a speaker with a voice (SPEAKERS: Nova, in Last Known Position; 0254) is heard.
   test/no-speech-synthesis.test.mjs keeps the computer's voice out of the app, the games and the store games' sandbox. */
import { audio, isQuiet } from './sound.js';
import { LINES } from './voice-lines.js';

/* Each speaker: how fast they talk (only for timing scenes: lineTime), and whether their recordings are played (voice). Nova speaks in Last
   Known Position only (0254); everyone else, and every other screen and game ('cubo'), is quiet. */
export const SPEAKERS = { nova: { rate: 1.05, voice: true }, robot: { rate: 0.8 }, cubo: { rate: 1.05 } };

/* The recordings that say text: the line's own, or one for each of its
   sentences - or null, when it isn't all recorded. */
export function clipsFor(text, lines = LINES){
  const t = text.trim();
  if (lines[t]) return [lines[t]];
  const parts = t.split(/(?<=[.!?])\s+/);
  if (parts.length < 2) return null;
  const clips = parts.map(p => lines[p]);
  return clips.every(Boolean) ? clips : null;
}

/* GAP: the breath between sentences played one after another. */
const GAP = 0.15;

/* About how long a line takes to say, in seconds: for timing scenes the
   same whether or not there's a voice to hear - the recording's own
   length when there is one. */
export function lineTime(text, who = 'nova'){
  const clips = SPEAKERS[who].voice ? clipsFor(text) : null;
  if (clips) return clips.reduce((n, c) => n + c.secs, 0) + GAP * (clips.length - 1) + 0.2;
  const words = text.trim().split(/\s+/).length;
  /* (and the pauses the voice takes: at a dash or a trailing-off, and between sentences) */
  const pauses = (text.match(/\u2014|\.\.\.|\u2026/g) || []).length * 0.35 + (text.trim().split(/(?<=[.!?])\s+/).length - 1) * 0.2;
  return 0.4 + words / (2.6 * SPEAKERS[who].rate) + pauses;
}

/* ---------- the recordings ---------- */

/* a recording's address: its own file in src/assets/voice/, fetched only when it plays (not packed into the code) */
export const clipUrl = (clip) => new URL(`../assets/voice/${clip.file}.mp3`, import.meta.url).href;
const Player = () => (typeof window !== 'undefined' && window.Audio) || (typeof Audio !== 'undefined' ? Audio : null);
/* now: what's playing; later: the lines waiting their turn (polite). */
let now = null, later = [];
/* Play clips, one after another; then whatever's waiting. */
function play(clips){
  const A = Player(); if (!A) return;
  const job = { clips, k: 0, el: null, gap: null };
  now = job;
  const next = () => {
    if (now !== job) return;
    if (job.k >= clips.length){ now = null; const w = later.shift(); if (w) w(); return; }
    const el = job.el = new A(clipUrl(clips[job.k++]));
    el.volume = Math.min(1, audio.volume * 1.4);
    el.onended = () => { job.gap = setTimeout(next, GAP * 1000); };
    el.onerror = () => next();
    const p = el.play && el.play();
    if (p && p.catch) p.catch(() => {});
  };
  next();
}
function stopClips(){
  later = [];
  if (!now) return;
  const job = now; now = null;
  clearTimeout(job.gap);
  if (job.el){ job.el.onended = job.el.onerror = null; job.el.pause && job.el.pause(); }
}

export const voice = {
  /* Say text, as who: its recording if there is one (and they have a voice); otherwise nothing is said. */
  say(text, who = 'cubo', polite = false){
    if (audio.muted || isQuiet()) return;
    const clips = SPEAKERS[who].voice ? clipsFor(text) : null;
    if (!clips || !Player()) return;
    if (polite && now){ later.push(() => play(clips)); return; }
    voice.hush(); play(clips);
  },
  hush(){ stopClips(); },
  /* Whether a recording is playing (or waiting its turn). */
  get speaking(){ return !!now || later.length > 0; },
  get playing(){ return !!now; }
};
