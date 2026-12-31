/* Every sound effect in Orlis Play is made here, from a handful of oscillators
   and a noise buffer. One exception: Pop Party's hits are recordings (0264),
   shipped with the app, so it all still works with the network unplugged. */
import { createAction } from './action.js';
import { createSoundtrack } from './soundtrack.js';
import { songPlayer } from './songs.js';

let AC = null, master = null, musicGain = null, holdGain = null, held = false;
let state = { vol: 0.7, muted: false };

try {
  const saved = JSON.parse(localStorage.getItem('orlis_audio') || 'null');
  if (saved) state = { ...state, ...saved };
} catch (e) {}

/* Songs from the family's music folder, if the launcher found any. */
const songs = createSoundtrack({
  tracks: typeof window !== 'undefined' && Array.isArray(window.ORLIS_MUSIC) ? window.ORLIS_MUSIC : []
});

/* A game's own recorded song (songs.js) sits at the app's volume and mute like everything else. */
songPlayer.setVolume(state.vol, state.muted);

function save(){
  try { localStorage.setItem('orlis_audio', JSON.stringify(state)); } catch (e) {}
}

let musicFilter = null, ukeBus = null, reverbIn = null;

/* A room for the music to sit in: a burst of noise dying away over a couple
   of seconds is all a convolution reverb needs to sound like a hall. */
function impulse(c, secs){
  const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++){
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.5);
  }
  return b;
}
function ctx(){
  if (!AC){
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain();
    master.gain.value = state.muted ? 0 : state.vol;
    /* A full band plus a flurry of pops can stack past full scale; the
       compressor rounds that off instead of letting it crackle. */
    const comp = AC.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    comp.attack.value = 0.004; comp.release.value = 0.18;
    master.connect(comp); comp.connect(AC.destination);
    musicGain = AC.createGain();
    musicGain.gain.value = 0.6 * 0.5;
    /* Wide open normally; slow motion softens the top end. */
    musicFilter = AC.createBiquadFilter();
    musicFilter.type = 'lowpass'; musicFilter.frequency.value = 20000;
    /* (and a tap the games can close: freeze dance stops the music dead) */
    holdGain = AC.createGain(); holdGain.gain.value = held ? 0 : 1;
    musicGain.connect(musicFilter); musicFilter.connect(holdGain); holdGain.connect(master);
    /* The ukulele's body: a little warmth low down, the harshest top taken
       off, the way a small wooden box colours a string. */
    ukeBus = AC.createGain();
    const body = AC.createBiquadFilter(), top = AC.createBiquadFilter();
    body.type = 'peaking'; body.frequency.value = 280; body.Q.value = 1; body.gain.value = 3;
    top.type = 'lowpass'; top.frequency.value = 5000;
    ukeBus.connect(body); body.connect(top); top.connect(musicGain);
    /* A small warm room rather than a hall. */
    const verb = AC.createConvolver(), verbOut = AC.createGain();
    verb.buffer = impulse(AC, 1.6);
    reverbIn = AC.createGain();
    verbOut.gain.value = 0.32;
    reverbIn.connect(verb); verb.connect(verbOut); verbOut.connect(musicGain);
  }
  loadHits();
  if (AC.state === 'suspended') AC.resume();
  return AC;
}

/* Pop Party's recorded hits (0264): one small file with a hit at the start of each second. name -> [its first second, how many takes].
   Until the file is in (or if it can't be read), hit() says false and the made sound plays instead. */
const HITS = { pop: [0, 4], splat: [4, 3], slice: [7, 3], swipe: [10, 1], giant: [11, 1] }, lastTake = {};
let hits = null, hitsAsked = null;
export const loadHits = () => hitsAsked ??= (async () => {
  try {
    const file = await (await fetch(new URL('../assets/hits/pop-party.ogg', import.meta.url))).arrayBuffer();
    hits = await ctx().decodeAudioData(file);
  } catch {}
})();
function hit(name, gain, rate = 1){
  if (!hits) return false;
  const c = ctx(), [at, n] = HITS[name], s = c.createBufferSource(), g = c.createGain();
  const take = lastTake[name] = ((lastTake[name] ?? 0) + 1 + Math.floor(Math.random() * (n - 1))) % n;      /* (never the same take twice running) */
  s.buffer = hits; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g); g.connect(master); s.start(c.currentTime, at + take, 1);
  return true;
}

let lastBurst = -1, noiseBuf = null, fireBedNodes = null, crashNodes = null;
function noiseBuffer(){
  const c = ctx();
  if (!noiseBuf){
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.6, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
function noise(){
  const s = ctx().createBufferSource(); s.buffer = noiseBuffer(); return s;
}

function blip({ freq = 440, to = null, dur = 0.16, type = 'sine', gain = 0.3, delay = 0, bend = 0, attack = 0.012 }){
  const c = ctx(), t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  else if (bend) o.frequency.linearRampToValueAtTime(Math.max(20, freq + bend), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function hiss({ dur = 0.18, gain = 0.25, hp = 900, delay = 0, sweep = 0, type = 'highpass', q = 1 }){
  const c = ctx(), t = c.currentTime + delay;
  const s = noise(), f = c.createBiquadFilter(), g = c.createGain();
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(hp, t);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(80, hp + sweep), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t); s.stop(t + dur + 0.02);
}

/* Dry leaves crunching, built sample by sample (a hiss through one filter is what made the old sweep sound fake). A real crunch is hundreds of tiny
   cracks, each a click that rings for a millisecond or two at its own pitch, coming in little clusters with very uneven loudness (most faint, a few
   sharp), over a soft papery shuffle of leaves sliding on leaves. So: `rate` cracks a second on average, bunched by a wobbling density; each one a
   short decaying burst of noise through its own resonance (1.2-7 kHz, lower and fuller as `low` 0..1 grows); the shuffle under them follows how busy
   the cracks are. Fresh randomness every call, so no two sweeps are alike. */
function leafCrunch({ dur = 0.25, rate = 200, gain = 0.6, low = 0, delay = 0 }){
  const c = ctx(), sr = c.sampleRate, t = c.currentTime + delay;
  const n = Math.max(1, Math.floor(sr * (dur + 0.03))), buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const busy = new Float32Array(n);
  /* the cracks: a Poisson stream, its rate wobbling (clusters), under an envelope that comes in fast and tails off */
  const env = (x) => Math.min(1, x / 0.025) * Math.pow(Math.max(0, 1 - x / dur), 0.7);
  const ph = Math.random() * 6.28, wob = 9 + Math.random() * 10;
  let x = 0;
  for (;;){
    x += -Math.log(1 - Math.random()) / rate;
    if (x >= dur) break;
    const dens = 0.35 + 0.65 * Math.max(0, Math.sin(ph + x * wob * 6.283)) ** 2;
    if (Math.random() > dens) continue;
    const e = env(x); if (e <= 0.01) continue;
    const big = Math.random() < 0.08;                                                  /* (a few sharp snaps among many little ticks) */
    const amp = e * (big ? 0.6 + 0.4 * Math.random() : 0.05 + 0.3 * Math.random() ** 2.5);
    const f = (big ? 1200 + 2400 * Math.random() : 1800 + 5200 * Math.random()) * (1 - 0.35 * low);
    const q = 1.2 + 2.5 * Math.random(), len = Math.floor(sr * (0.0004 + 0.0022 * Math.random() + (big ? 0.002 : 0)));
    const ring = Math.floor(sr * 0.004), s0 = Math.floor(x * sr);
    /* a two-pole band-pass (RBJ) on a decaying noise burst */
    const w = 2 * Math.PI * Math.min(f, sr * 0.45) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al;
    const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < len + ring && s0 + i < n; i++){
      const xi = i < len ? (Math.random() * 2 - 1) * Math.exp(-4 * i / len) : 0;
      const y = b0 * xi + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = xi; y2 = y1; y1 = y;
      d[s0 + i] += amp * y * 3;
    }
    for (let i = 0; i < len * 6 && s0 + i < n; i++) busy[s0 + i] += amp;
  }
  /* the shuffle: noise, softly high-passed, following how busy the cracks are (smoothed) */
  let sm = 0, lp = 0, prev = 0;
  const k = 1 - Math.exp(-1 / (sr * 0.012));
  for (let i = 0; i < n; i++){
    sm += (Math.min(1, busy[i] * 2) - sm) * k;
    const r = Math.random() * 2 - 1; lp += (r - lp) * 0.35;
    const hpv = lp - prev; prev = lp;
    d[i] += hpv * sm * (0.35 + 0.25 * low) * env(i / sr);
  }
  const s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; s.playbackRate.value = 0.94 + Math.random() * 0.12;
  hp.type = 'highpass'; hp.frequency.value = 450; hp.Q.value = 0.5;
  g.gain.value = gain;
  s.connect(hp); hp.connect(g); g.connect(master);
  s.start(t);
}

/* A kalimba note: a plucked metal tine - the note, a faint octave, and the
   quick bright 'tink' of the tine itself - in a small warm room. */
let kalRoom = null;
function kalimba(m, t, gain = 0.3, dur = 2){
  const c = ctx(), f = 440 * Math.pow(2, (m - 69) / 12);
  if (!kalRoom){
    kalRoom = c.createGain();
    const verb = c.createConvolver(), wet = c.createGain();
    verb.buffer = impulse(c, 1.4); wet.gain.value = 0.28;
    kalRoom.connect(master); kalRoom.connect(verb); verb.connect(wet); wet.connect(master);
  }
  for (const [r, a, dec] of [[1, 1, 0.9], [2, 0.08, 0.3], [5.4, 0.15, 0.04]]){
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f * r;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * a, t + 0.003);
    g.gain.setTargetAtTime(0, t + 0.003, dec);
    o.connect(g); g.connect(kalRoom);
    o.start(t); o.stop(t + Math.min(dur, dec * 7 + 0.05));
  }
}

/* The major pentatonic: steps that sound sweet in any order. */
const PENT = [0, 2, 4, 7, 9];

/* A streak nudges each pop's pitch up a little at a time. */
const lift = (combo) => Math.pow(2, Math.min(combo, 12) / 24);

/* A short burst of noise into the room, for a touch of space around a hit. */
function verbHit(amount){
  const c = ctx(), s = noise(), g = c.createGain(), t = c.currentTime;
  g.gain.setValueAtTime(amount, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  s.connect(g); g.connect(reverbIn); s.start(t); s.stop(t + 0.05);
}

/* the count-up's ticks climb these (C major pentatonic, C5 to G6) */
const COUNT_STEPS = [72, 74, 76, 79, 81, 84, 86, 88, 91];
/* a soft pluck: a sine with a 4 ms rise and an exponential ring of `dur` (no hard edge, so no click however fast they come) */
function countPluck(freq, gain, dur){
  const c = ctx(), t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  /* A footstep: a soft boot on dirt - a low thud and a little scuff; k
     varies it so a run of them isn't one sound over and over. */
  step(k = 0, gain = 1){ blip({ freq: 95 + k * 12, to: 55, dur: 0.07, type: 'sine', gain: 0.16 * gain }); hiss({ dur: 0.05, gain: 0.05 * gain, hp: 900 + k * 300, type: 'bandpass', q: 0.8 }); },
  /* Ears ringing after a knock: a thin high tone fading away. */
  ringing(){ blip({ freq: 3400, dur: 2.4, type: 'sine', gain: 0.025 }); blip({ freq: 3460, dur: 2.2, type: 'sine', gain: 0.015 }); },
  /* Waking up after the crash (Last Known Position's opening). The ears
     ringing: a long thin tone, wavering, slowly fading - loud, then
     less as you come round (k: how loud, 0..1). */
  earRing(k = 1){
    const c = ctx(), t = c.currentTime;
    for (const [f, g] of [[3520, 0.0025]]){
      const o = c.createOscillator(), gn = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      lfo.frequency.value = 0.7 + Math.random() * 0.6; lg.gain.value = f * 0.004; lfo.connect(lg); lg.connect(o.frequency);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g * k + 0.0001, t + 1.2); gn.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
      o.connect(gn); gn.connect(master); o.start(t); o.stop(t + 6.1); lfo.start(t); lfo.stop(t + 6.1);
    }
  },
  /* A fire burning nearby: a low roar, for `dur` seconds - muffled (low
     cut-off) while you're still out of it, clearer as you come round. */
  fireRoar(k = 1, dur = 1.2, clear = 0){
    const c = ctx(), t = c.currentTime, s = noise(), f = c.createBiquadFilter(), g = c.createGain();
    s.loop = true;
    /* (a broad rushing band - the body of the flames - and a deep rumble
       under it, both swelling and easing as the fire breathes) */
    f.type = 'bandpass'; f.frequency.value = 420 + 700 * clear; f.Q.value = 0.45;
    const lo = c.createBiquadFilter(), lg = c.createGain(), s2 = noise(); s2.loop = true;
    lo.type = 'lowpass'; lo.frequency.value = 160; lg.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((0.45 + 0.25 * clear) * k, t + dur * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    lg.gain.setValueAtTime(0.0001, t); lg.gain.linearRampToValueAtTime(1.2 * k, t + dur * 0.4); lg.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
    s2.connect(lo); lo.connect(lg); lg.connect(master); s2.start(t, 0.3); s2.stop(t + dur + 0.05);
  },
  /* ...and its crackle: one sharp little click of burning wood - now and
     then two or three together, now and then a bigger pop. Called often
     (a dozen or more a second) it's a fire. Muffled (clear 0) the clicks
     are duller. */
  fireCrackle(k = 1, clear = 0){
    const n = Math.random() < 0.25 ? 2 + Math.floor(Math.random() * 3) : 1;
    for (let j = 0; j < n; j++) hiss({ dur: 0.003 + Math.random() * 0.01, gain: (0.5 + Math.random() * 0.6) * k, hp: (2200 + Math.random() * 4500) * (0.5 + 0.5 * clear), type: 'bandpass', q: 0.7, delay: j * (0.01 + Math.random() * 0.03) });
    if (Math.random() < 0.08){ hiss({ dur: 0.03, gain: 0.5 * k, hp: 500 + 700 * clear, type: 'bandpass', q: 0.7 }); blip({ freq: 140, to: 70, dur: 0.05, type: 'sine', gain: 0.18 * k }); }
  },
  /* The fire's own low, steady burning under the crackles - flickering a
     little all the time, never swelling like waves. Call every frame with
     how loud (k) and how clear; fireOut() to put it out. */
  fireBed(k = 1, clear = 0){
    const c = ctx(), t = c.currentTime;
    if (!fireBedNodes){
      const s = noise(), lp = c.createBiquadFilter(), g = c.createGain(), s2 = noise(), bp = c.createBiquadFilter(), g2 = c.createGain();
      s.loop = true; s2.loop = true;
      lp.type = 'lowpass'; lp.frequency.value = 220; g.gain.value = 0;
      bp.type = 'bandpass'; bp.frequency.value = 3000; bp.Q.value = 0.8; g2.gain.value = 0;
      s.connect(lp); lp.connect(g); g.connect(master); s2.connect(bp); bp.connect(g2); g2.connect(master);
      s.start(t); s2.start(t, 0.27);
      fireBedNodes = { s, s2, lp, g, g2, next: 0 };
    }
    const f = fireBedNodes;
    if (t >= f.next){
      f.next = t + 0.04 + Math.random() * 0.06;
      f.g.gain.setTargetAtTime(k * 0.12 * (0.7 + 0.5 * Math.random()), t, 0.03);
      f.g2.gain.setTargetAtTime(k * 0.02 * (0.4 + clear) * (0.5 + Math.random()), t, 0.03);
      f.lp.frequency.setTargetAtTime(180 + 260 * clear + Math.random() * 60, t, 0.05);
    }
  },
  fireOut(){
    if (!fireBedNodes) return;
    const f = fireBedNodes, t = ctx().currentTime; fireBedNodes = null;
    f.g.gain.setTargetAtTime(0, t, 0.3); f.g2.gain.setTargetAtTime(0, t, 0.3);
    f.s.stop(t + 1.5); f.s2.stop(t + 1.5);
  },
  /* Voices, far off, over a crackly radio: a few muffled syllables,
     rising and falling like someone talking - no words you could make
     out - with static under them. */
  chatter(k = 1, clear = 1){
    const c = ctx(), t0 = c.currentTime, n = 4 + Math.floor(Math.random() * 6), base = 150 + Math.random() * 110;
    const bp = c.createBiquadFilter(), lp = c.createBiquadFilter(), out = c.createGain();
    /* (muffled, as if underwater, till the eyes are open: clear 0..1) */
    bp.type = 'bandpass'; bp.frequency.value = 500 + 600 * clear; bp.Q.value = 1.6 - 0.6 * clear;
    lp.type = 'lowpass'; lp.frequency.value = 450 + 1900 * clear;
    out.gain.value = 0.5 * k;
    bp.connect(lp); lp.connect(out); out.connect(master); if (reverbIn) out.connect(reverbIn);
    let at = t0;
    for (let j = 0; j < n; j++){
      const d = 0.08 + Math.random() * 0.16, o = c.createOscillator(), g = c.createGain(), f = base * (0.85 + Math.random() * 0.4);
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * (0.85 + Math.random() * 0.35), at + d);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.12, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g); g.connect(bp); o.start(at); o.stop(at + d + 0.02);
      at += d + (Math.random() < 0.2 ? 0.25 : 0.03 + Math.random() * 0.06);
    }
    hiss({ dur: at - t0 + 0.15, gain: 0.018 * k, hp: 2500, type: 'bandpass', q: 0.6 });
  },
  /* A breath inside the helmet: in, then out - a soft rushing close to
     the ears, ringing a little in the helmet. k: how loud; quick: faster. */
  breath(k = 1, quick = 0){
    const c = ctx(), t = c.currentTime, inn = 1.1 - quick * 0.4, out = 1.4 - quick * 0.5;
    for (const [d, dur, f0, f1, g] of [[0, inn, 700, 1300, 0.12], [inn + 0.15, out, 1100, 600, 0.1]]){
      const s = noise(), f = c.createBiquadFilter(), gn = c.createGain(); s.loop = true;
      f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(f0, t + d); f.frequency.linearRampToValueAtTime(f1, t + d + dur);
      gn.gain.setValueAtTime(0.0001, t + d); gn.gain.linearRampToValueAtTime(g * k, t + d + dur * 0.45); gn.gain.linearRampToValueAtTime(0.0001, t + d + dur);
      s.connect(f); f.connect(gn); gn.connect(master); s.start(t + d); s.stop(t + d + dur + 0.05);
    }
  },
  /* A soft gust of wind through the trees. */
  wind(k = 1){
    const c = ctx(), t = c.currentTime, dur = 3 + Math.random() * 2, s = noise(), f = c.createBiquadFilter(), g = c.createGain(); s.loop = true;
    f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(700 + Math.random() * 400, t + dur * 0.5); f.frequency.linearRampToValueAtTime(350, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * k, t + dur * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  },
  /* A bird - well, something like one - singing a few notes in the trees. */
  bird(k = 1){
    const base = 2200 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4), up = Math.random() < 0.5;
    for (let j = 0; j < n; j++){ const f = base * (1 + (up ? j : n - j) * 0.06); blip({ freq: f, to: f * (1.25 + Math.random() * 0.3), dur: 0.07 + Math.random() * 0.05, type: 'sine', gain: 0.05 * k, delay: j * (0.1 + Math.random() * 0.05) }); }
  },
  /* Far off, a great creature calling: a long low friendly hoot, rising and
     falling, echoing round the hills. */
  giantCall(k = 1){
    const c = ctx(), t = c.currentTime;
    for (const [mul, g, type] of [[1, 0.16, 'sine'], [2, 0.05, 'triangle'], [3.01, 0.015, 'sine']]){
      const o = c.createOscillator(), gn = c.createGain(), v = c.createOscillator(), vg = c.createGain(), lp = c.createBiquadFilter();
      o.type = type; lp.type = 'lowpass'; lp.frequency.value = 900;
      o.frequency.setValueAtTime(120 * mul, t); o.frequency.linearRampToValueAtTime(165 * mul, t + 0.9); o.frequency.linearRampToValueAtTime(150 * mul, t + 1.6); o.frequency.linearRampToValueAtTime(105 * mul, t + 2.6);
      v.frequency.value = 5; vg.gain.value = 3 * mul; v.connect(vg); vg.connect(o.frequency);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g * k, t + 0.5); gn.gain.linearRampToValueAtTime(g * k * 0.8, t + 2); gn.gain.linearRampToValueAtTime(0.0001, t + 2.8);
      o.connect(lp); lp.connect(gn); gn.connect(master); if (reverbIn) gn.connect(reverbIn);
      o.start(t); o.stop(t + 2.9); v.start(t); v.stop(t + 2.9);
    }
  },
  /* Coming down in the ship: a deep rumble building and building, the
     hull roaring - cut short by crashImpact. */
  crashRumble(dur = 7.4){
    const c = ctx(), t = c.currentTime, s = noise(), f = c.createBiquadFilter(), g = c.createGain(); s.loop = true;
    f.type = 'lowpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(1400, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25, t + 1); g.gain.linearRampToValueAtTime(0.7, t + dur);
    const o = c.createOscillator(), og = c.createGain(), ol = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(42, t); o.frequency.linearRampToValueAtTime(70, t + dur);
    ol.type = 'lowpass'; ol.frequency.value = 160;
    og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.18, t + dur);
    s.connect(f); f.connect(g); g.connect(master); o.connect(ol); ol.connect(og); og.connect(master);
    s.start(t); o.start(t); s.stop(t + dur + 2); o.stop(t + dur + 2);
    crashNodes = { g, og };
  },
  /* The ground: one big soft thump, the rumble gone at once - then quiet. */
  crashImpact(){
    const c = ctx(), t = c.currentTime;
    if (crashNodes){ for (const n of [crashNodes.g, crashNodes.og]){ n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(n.gain.value, t); n.gain.linearRampToValueAtTime(0.0001, t + 0.08); } crashNodes = null; }
    blip({ freq: 90, to: 28, dur: 1.2, type: 'sine', gain: 0.7 });
    hiss({ dur: 0.6, gain: 0.4, hp: 700, type: 'lowpass', q: 0.5 });
    hiss({ dur: 0.25, gain: 0.15, hp: 2500 });
  },
  /* Waking, and it's calm out there: a soft warm chord humming in slowly,
     breathing a little, then fading away. */
  calmPad(k = 1, dur = 16){
    const c = ctx(), t = c.currentTime;
    for (const [f, g] of [[196, 0.035], [246.9, 0.025], [293.7, 0.025], [392, 0.012]]){
      const o = c.createOscillator(), o2 = c.createOscillator(), gn = c.createGain(), lp = c.createBiquadFilter(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 1.003;
      lp.type = 'lowpass'; lp.frequency.value = 900;
      lfo.frequency.value = 0.15 + Math.random() * 0.1; lg.gain.value = g * k * 0.3; lfo.connect(lg); lg.connect(gn.gain);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g * k, t + 4); gn.gain.setValueAtTime(g * k, t + dur - 5); gn.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(lp); o2.connect(lp); lp.connect(gn); gn.connect(master); if (reverbIn) gn.connect(reverbIn);
      for (const n of [o, o2, lfo]){ n.start(t); n.stop(t + dur + 0.1); }
    }
  },
  /* The title card: a deep, soft swell coming up out of the black, and
     fading away under it. */
  titleSwell(k = 1){
    const c = ctx(), t = c.currentTime;
    for (const [f, g, type] of [[55, 0.14, 'sine'], [82.4, 0.06, 'sine'], [110, 0.035, 'triangle']]){
      const o = c.createOscillator(), gn = c.createGain(), lp = c.createBiquadFilter();
      o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(200, t); lp.frequency.linearRampToValueAtTime(700, t + 3.5); lp.frequency.linearRampToValueAtTime(250, t + 7);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g * k, t + 3.5); gn.gain.linearRampToValueAtTime(g * k * 0.7, t + 5.5); gn.gain.linearRampToValueAtTime(0.0001, t + 7.5);
      o.connect(lp); lp.connect(gn); gn.connect(master); if (reverbIn) gn.connect(reverbIn);
      o.start(t); o.stop(t + 7.6);
    }
  },
  /* The visor's display switching on: a quick electronic chirp-chirp,
     thin and technical. */
  visorOn(k = 1){
    blip({ freq: 520, to: 1400, dur: 0.12, type: 'square', gain: 0.035 * k });
    blip({ freq: 1400, dur: 0.05, type: 'square', gain: 0.03 * k, delay: 0.16 });
    hiss({ dur: 0.08, gain: 0.05 * k, hp: 4000, delay: 0.02 });
  },
  /* Pulling back out of the helmet: a long soft breath of air. */
  pullBack(k = 1){ hiss({ dur: 2.4, gain: 0.07 * k, hp: 250, sweep: 900, type: 'bandpass', q: 0.6 }); },
  /* The radio ringing: a quick two-tone trill. */
  trill(){ for (let k = 0; k < 6; k++) blip({ freq: k % 2 ? 1320 : 1760, dur: 0.06, type: 'square', gain: 0.05, delay: k * 0.07 }); },
  /* ---- urgency (Last Known Position) ---- */
  /* A countdown beep: a short, clean electronic pip - higher for the last ones. */
  beep(hi = false){ blip({ freq: hi ? 1760 : 1320, dur: hi ? 0.09 : 0.07, type: 'square', gain: 0.07 }); blip({ freq: hi ? 1760 : 1320, dur: 0.05, type: 'sine', gain: 0.08 }); },
  /* An alarm pip that climbs as k goes 0..1: something's about to happen. */
  alarm(k = 0){ blip({ freq: 700 + 900 * k, to: 760 + 1000 * k, dur: 0.1, type: 'sawtooth', gain: 0.05 }); },
  /* A klaxon: two low honks. */
  klaxon(){ for (const d of [0, 0.32]){ blip({ freq: 220, to: 180, dur: 0.28, type: 'sawtooth', gain: 0.12, delay: d }); blip({ freq: 277, to: 230, dur: 0.28, type: 'square', gain: 0.05, delay: d }); } },
  /* A heartbeat: lub-dub, low and soft. */
  heartbeat(k = 1){
    /* lub-dub: each beat a deep thump (felt on big speakers) with a body
       of muffled thud a laptop's small speakers can still play */
    for (const [d, g] of [[0, 1], [0.24, 0.7]]){
      blip({ freq: 70, to: 45, dur: 0.16, type: 'sine', gain: 0.4 * g * k, delay: d });
      blip({ freq: 150, to: 90, dur: 0.12, type: 'triangle', gain: 0.22 * g * k, delay: d });
      hiss({ dur: 0.1, gain: 0.35 * g * k, hp: 220, type: 'lowpass', q: 0.8, delay: d });
    }
  },
  /* Incoming: a sharp double beep. */
  alert(){ for (const d of [0, 0.14]) blip({ freq: 1180, dur: 0.09, type: 'square', gain: 0.08, delay: d }); },
  /* A hit taken: a crunch and a thump. */
  /* Tumble Town (the candy crash): a domino's tock (a woody knock with a little marimba note, a step up the scale for each domino down the line, so a run plays a rising scale), */
  tumbleClack(step = 0){
    const m = COUNT_STEPS[step % COUNT_STEPS.length] - 12 + 12 * Math.floor((step % 18) / 9);
    blip({ freq: mtof(m), dur: 0.11, type: 'triangle', gain: 0.22 }); blip({ freq: mtof(m) * 2.01, dur: 0.05, type: 'sine', gain: 0.07 });
    hiss({ dur: 0.035, gain: 0.27, hp: 1900, type: 'bandpass', q: 3.5 });
  },
  /* a candy building coming down: a sugary crunch (hundreds of tiny cracks), a soft low thump under it and a few glassy tinkles of hard candy (size 0.5..1.5) */
  tumbleCrunch(size = 1){
    const k = Math.max(0.4, Math.min(1.5, size)) * 0.34;      /* (levelled: tools/sfx-levels.mjs) */
    leafCrunch({ dur: 0.22 + 0.18 * k, rate: 320 + 200 * k, gain: 0.5 * k, low: 0.8 });
    blip({ freq: 130, to: 48, dur: 0.24 + 0.1 * k, type: 'sine', gain: 0.3 * k });
    const t = ctx().currentTime; for (let i = 0; i < 3; i++) bell(96 + Math.floor(Math.random() * 10), t + 0.03 + i * 0.045 + Math.random() * 0.03, 0.022 * k, 0.35, master);
  },
  /* the jawbreaker's landing: a huge sugary smash */
  tumbleSmash(){
    blip({ freq: 95, to: 26, dur: 1.1, type: 'sine', gain: 0.15 });
    hiss({ dur: 0.55, gain: 0.08, hp: 650, type: 'lowpass', q: 0.5 });
    leafCrunch({ dur: 0.5, rate: 700, gain: 0.19, low: 1 });
    verbHit(0.14); sparkles(0.15);
  },
  /* a candy volcano going off: a deep rumble, then a fountain of bubbling blorps (big: the giant one) */
  tumbleErupt(big = false){
    const k = (big ? 1 : 0.75) * (big ? 0.3 : 0.39);      /* (levelled) */
    blip({ freq: 72, to: 24, dur: 1.5, type: 'sine', gain: 0.45 * k });
    hiss({ dur: 1.1, gain: 0.22 * k, hp: 320, type: 'lowpass', q: 0.6 });
    hiss({ dur: 0.7, gain: 0.08 * k, hp: 600, sweep: 3200, delay: 0.1 });
    for (let i = 0; i < (big ? 9 : 6); i++){ const f = 180 + Math.random() * 260; blip({ freq: f, to: f * (1.8 + Math.random()), dur: 0.09 + Math.random() * 0.05, type: 'sine', gain: 0.1 * k, delay: 0.12 + i * 0.09 + Math.random() * 0.04 }); }
    sparkles(0.3);
  },
  /* the soda rocket: a fizzing rise with bubbles popping in it */
  tumbleFizz(){
    hiss({ dur: 1.3, gain: 0.2, hp: 500, sweep: 6500 });
    hiss({ dur: 0.9, gain: 0.1, hp: 3000, type: 'bandpass', q: 2, sweep: 4000, delay: 0.1 });
    for (let i = 0; i < 8; i++){ const f = 500 + Math.random() * 700 + i * 90; blip({ freq: f, to: f * 1.6, dur: 0.05, type: 'sine', gain: 0.07, delay: 0.05 + i * 0.12 + Math.random() * 0.05 }); }
  },
  /* a gumball machine popping: a fat pop and a rattle of gumballs bouncing away */
  tumbleGumballs(){
    blip({ freq: 520, to: 160, dur: 0.12, type: 'sine', gain: 0.19 }); hiss({ dur: 0.06, gain: 0.11, hp: 1400, type: 'bandpass', q: 1.2 });
    for (let i = 0; i < 7; i++){ const f = 1400 + Math.random() * 1600; blip({ freq: f, to: f * 0.8, dur: 0.03, type: 'triangle', gain: 0.038 * (1 - i / 9), delay: 0.07 + i * 0.055 + Math.random() * 0.03 }); }
  },
  crunch(){ hiss({ dur: 0.14, gain: 0.22, hp: 600, sweep: -300, type: 'bandpass', q: 0.9 }); blip({ freq: 140, to: 50, dur: 0.18, type: 'sine', gain: 0.35 }); },
  /* The skull path: a big low drum hit and a dark chord. */
  stinger(){ blip({ freq: 90, to: 38, dur: 0.6, type: 'sine', gain: 0.5 }); hiss({ dur: 0.5, gain: 0.15, hp: 200, sweep: -100 });
    for (const f of [146.8, 174.6, 207.7]) blip({ freq: f, dur: 0.9, type: 'sawtooth', gain: 0.03, delay: 0.02 }); },
  tick(){ blip({ freq: 1500, dur: 0.05, type: 'square', gain: 0.28 }); },      /* (0092: +9 dB: it was 13 dB under every other beep) */
  /* A gentle, rounded bloop with the faintest click and a touch of room.
     size 0 is the smallest balloon, 1 the biggest - bigger is lower and
     longer; combo is how far into a streak it is. */
  pop(size = 0.5, combo = 0){
    const f = (560 - size * 300) * lift(combo);
    blip({ freq: f, to: f * 0.38, dur: 0.1 + size * 0.06, type: 'sine', gain: 0.2 });      /* (0092: -4 dB, so the pop sits with the other action sounds) */
    hiss({ dur: 0.012, gain: 0.05, hp: 3200, type: 'bandpass', q: 1.2 });
    verbHit(0.08);
  },
  /* Pop Party's pop: a recorded one, wetter when it is cut (lower for a big balloon, higher along a streak). The made one: a hard snap, a round body that drops (lower and heavier for a big balloon, higher along a streak), a thump under it and a
     few wet drops after, each a little different so a run of them never sounds like one machine. One right on top of another is quieter (k). */
  burst(size = 0.5, combo = 0, cut = false){
    const v = 0.92 + Math.random() * 0.16, f = (980 - size * 560) * lift(combo * 2) * v, now = ctx().currentTime, k = now - lastBurst < 0.07 ? 0.4 : 1;
    lastBurst = now;
    if (hit(cut ? 'splat' : 'pop', 0.3 * k, (1.25 - size * 0.45) * lift(combo) * v)) return;
    hiss({ dur: 0.035, gain: 0.5 * k, hp: 2200 * v });
    blip({ freq: f, to: f * 0.3, dur: 0.08 + size * 0.04, type: 'triangle', gain: 0.23 * k, attack: 0.002 });
    blip({ freq: 190 - size * 70, to: 48, dur: 0.09 + size * 0.07, gain: 0.14 * k, attack: 0.003 });
    for (let i = 0; i < 3; i++) hiss({ dur: 0.045, gain: (0.13 - i * 0.03) * k, hp: 900 + Math.random() * 1500, sweep: -500, type: 'bandpass', q: 3, delay: 0.03 + i * 0.03 + Math.random() * 0.015 });
  },
  /* A hand slicing through a balloon: a quick, bright cut of air. */
  slash(){
    const v = 0.9 + Math.random() * 0.25;
    if (hit('slice', 0.2, v)) return;
    hiss({ dur: 0.13, gain: 1, hp: 1300 * v, sweep: 5200, type: 'bandpass', q: 1.6 });
    hiss({ dur: 0.09, gain: 0.12, hp: 6000 });
  },
  /* Several balloons in one swipe: a thump and a run of bells, one for each balloon (up to eight), so a bigger sweep climbs higher. */
  sweep(n = 3){
    const t = ctx().currentTime + 0.01;
    hit('swipe', 0.25) || blip({ freq: 170, to: 45, dur: 0.2, gain: 0.24, attack: 0.003 });
    for (let i = 0; i < Math.min(n, 8); i++) bell(76 + PENT[i % 5] + 12 * Math.floor(i / 5), t + i * 0.045, 0.075, 0.4, master);
  },
  /* Pop Party's giant balloon going off. */
  blast(){ hit('giant', 0.4) || sfx.boom(); },
  /* ---- Firefly Night ---- */
  /* A firefly caught: a tiny high bell, climbing with each one held. */
  firefly(k = 0){
    bell(84 + PENT[k % 5], ctx().currentTime, 0.06, 0.45, master);
    hiss({ dur: 0.15, gain: 0.03, hp: 8000 });
  },
  /* Fireflies slipping free: a soft falling shimmer. */
  flyaway(){
    const t = ctx().currentTime;
    [0, 1, 2].forEach(i => bell(91 - i * 3, t + i * 0.06, 0.03, 0.5, master));
  },
  /* Into the jar: a glassy plink, stepping up as the jar fills. */
  jar(n = 1){
    bell(72 + PENT[n % 5] + 12 * Math.min(1, Math.floor(n / 5)), ctx().currentTime, 0.07, 0.35, master);
    blip({ freq: 2600, to: 2200, dur: 0.06, type: 'triangle', gain: 0.05 });
  },
  /* A full jar lifting away as a lantern: a warm rising swell and bells. */
  lantern(){
    hiss({ dur: 1.0, gain: 0.08, hp: 300, sweep: 2500 });
    const t = ctx().currentTime + 0.1;
    [0, 4, 7, 12, 16].forEach((s, i) => bell(72 + s, t + i * 0.12, 0.06, 0.6, master));
  },
  /* A firefly arriving in the sky as a star. */
  twinkle(){
    bell(96 + PENT[(Math.random() * 5) | 0], ctx().currentTime, 0.07, 0.6, master);      /* (0092: +9 dB) */
  },
  /* ---- the lake ---- */
  /* A fish nibbling: a tiny tug on the line. */
  nibble(){ blip({ freq: 880, to: 700, dur: 0.06, type: 'sine', gain: 0.08 }); },
  /* A splash: a fish on, or out of the water. */
  /* A chimebloom ringing: a soft bell note from a gentle scale, with its
     overtone, fading slowly - k how near. */
  chime(k = 1){ const f = [784, 880, 1047, 1175, 1319, 1568][Math.floor(Math.random() * 6)]; blip({ freq: f, dur: 1.6, type: 'sine', gain: 0.06 * k }); blip({ freq: f * 2.76, dur: 0.6, type: 'sine', gain: 0.012 * k }); },      /* (0092: +6 dB) */
  splash(){ hiss({ dur: 0.35, gain: 0.12, hp: 900, sweep: -500, type: 'bandpass', q: 0.8 }); blip({ freq: 300, to: 140, dur: 0.18, type: 'sine', gain: 0.12 }); },
  /* ---- Moon Bounce ---- */
  /* Floating back down onto the moon: a soft, low bump. */
  land(){
    blip({ freq: 150, to: 80, dur: 0.18, type: 'sine', gain: 0.18 });
    hiss({ dur: 0.15, gain: 0.04, hp: 400 });
  },
  /* ---- Fire Truck ---- */
  /* One note of the siren's two-tone, high or low: soft, not shrill. */
  siren(hi){ blip({ freq: hi ? 880 : 660, dur: 0.42, type: 'triangle', gain: 0.07 }); },
  /* The water landing: a short splashy hiss, called again and again. */
  spray(){ hiss({ dur: 0.16, gain: 0.035, hp: 1800, type: 'bandpass', q: 0.7 }); },
  meow(){
    blip({ freq: 700, to: 1050, dur: 0.18, type: 'triangle', gain: 0.12 });
    blip({ freq: 1050, to: 620, dur: 0.3, type: 'triangle', gain: 0.12, delay: 0.17 });
  },
  quack(){
    blip({ freq: 340, to: 260, dur: 0.14, type: 'sawtooth', gain: 0.06 });
    hiss({ dur: 0.12, gain: 0.03, hp: 900, type: 'bandpass', q: 3 });
  },
  /* Beep beep, on the way again. */
  honk(){
    [0, 0.22].forEach(d => {
      blip({ freq: 330, dur: 0.16, type: 'square', gain: 0.045, delay: d });
      blip({ freq: 415, dur: 0.16, type: 'square', gain: 0.035, delay: d });
    });
  },
  /* A job done: a bright run of bells. */
  hooray(){
    const t = ctx().currentTime;
    [0, 4, 7, 12, 16, 19].forEach((s, i) => bell(72 + s, t + i * 0.08, 0.075, 0.5, master));      /* (0092: +2 dB) */
  },
  /* A flower standing back up, a note higher each time. */
  bloom(k = 0){ bell(79 + PENT[k % 5], ctx().currentTime, 0.05, 0.5, master); },
  /* A glockenspiel run up through the chord. */
  rainbow(){
    const t = ctx().currentTime, ch = music.chord();
    [0, 1, 2, 3, 4, 5].forEach(i => bell(ch[i % 3] + 12 * (1 + Math.floor(i / 3)), t + i * 0.05, 0.07, 0.35, master));      /* (0092: -2 dB) */
    hiss({ dur: 0.5, gain: 0.05, hp: 7000 });
  },
  /* A short, soft "ouch": a little down-slide, not scary (n 2: the bar ran out - a longer wobble down). */
  ouch(n = 1){
    blip({ freq: 520, to: 300, dur: 0.16, type: 'triangle', gain: 0.3 });
    blip({ freq: 390, to: 220, dur: 0.14, type: 'sine', gain: 0.18, delay: 0.03 });
    if (n > 1) blip({ freq: 300, to: 140, dur: 0.5, type: 'sine', gain: 0.22, delay: 0.16 });
  },
  /* A slap on the giant: a rubbery boing, a little higher each time. */
  boing(n = 1){
    const f = 150 * Math.pow(2, n / 6);
    blip({ freq: f, to: f * 1.9, dur: 0.22, type: 'triangle', gain: 0.16 });      /* (0092: -6 dB) */
    blip({ freq: f * 0.5, dur: 0.12, type: 'sine', gain: 0.125 });
  },
  /* Into slow motion: everything sags downward. */
  slowmo(){
    blip({ freq: 700, to: 70, dur: 1.0, type: 'sine', gain: 0.16 });      /* (0092: -6 dB) */
    blip({ freq: 1050, to: 105, dur: 1.0, type: 'triangle', gain: 0.05 });
  },
  /* And back out: the same sweep, quick and upward. */
  speedup(){
    blip({ freq: 90, to: 800, dur: 0.45, type: 'sine', gain: 0.22 });      /* (0092: -2 dB) */
    hiss({ dur: 0.4, gain: 0.095, hp: 500, sweep: 4000 });
  },
  /* A little marching fanfare on the glockenspiel, with a snare. */
  parade(){
    const t = ctx().currentTime;
    [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => bell(72 + s, t + i * 0.12, 0.08, 0.3, master));
    [0, 0.24, 0.48, 0.72].forEach(d => hiss({ dur: 0.08, gain: 0.14, hp: 1800, type: 'bandpass', q: 0.7, delay: d }));
  },
  /* A balloon joining a bouquet: a soft pluck, climbing through the chord. */
  gather(k = 0){
    const ch = music.chord().slice().sort((a, b) => a - b);
    pluck(ch[k % 3] + 12 + 12 * (Math.floor(k / 3) % 2), ctx().currentTime + 0.01,
          { kind: 'lead', gain: 0.16, verb: 0.3, dest: master });
  },
  /* Everyone lifting off: a rising whoosh into a bright strum and bells. */
  liftoff(){
    hiss({ dur: 1.2, gain: 0.11, hp: 300, sweep: 5000 });      /* (0092: -2 dB) */
    sfx.combo(3);
    const t = ctx().currentTime + 0.4, ch = music.chord();
    [0, 1, 2, 3, 4, 5].forEach(i => bell(ch[i % 3] + 24 + 12 * Math.floor(i / 3), t + i * 0.09, 0.055, 0.5, master));
  },
  /* The last ten seconds (0087): one short tick a second, 10 down to 1; the last three (3, 2, 1) higher and a little louder. It plays on the effects bus,
     over the song, which it never ducks. */
  lastTick(n = 10){
    const high = n <= 3;
    blip({ freq: high ? 1320 : 880, dur: 0.07, type: 'triangle', gain: high ? 0.52 : 0.34 });   /* (owner, 2026-12-03: twice as loud) */
    blip({ freq: high ? 1980 : 1320, dur: 0.04, type: 'sine', gain: high ? 0.2 : 0.12 });
  },
  /* Ready... Set... GO! (0091): three rising beeps in the family of lastTick, a little softer and rounder than the high last-three ticks (n 1 low, 2 a step up, 3 the highest and a
     little longer). Same level as the doubled ticks and horn: loud enough over the room. */
  readyBeep(n = 1){
    const f = [660, 784, 1047][Math.max(0, Math.min(2, n - 1))], long = n >= 3;
    blip({ freq: f, dur: long ? 0.2 : 0.11, type: 'triangle', gain: long ? 0.55 : 0.4 });
    blip({ freq: f * 2, dur: long ? 0.12 : 0.06, type: 'sine', gain: long ? 0.2 : 0.12 });
  },
  /* A big moment's warning (0092): two quick rising notes, a fifth apart, just before its lettering lands ("Freeze!" is the exception: Cubo says it). In the family of the
     ticks and the Ready, Set beeps (triangle with a sine an octave up), short, and at the same level as the first of them. */
  momentWarn(){
    blip({ freq: 784, dur: 0.09, type: 'triangle', gain: 0.4 });
    blip({ freq: 1568, dur: 0.05, type: 'sine', gain: 0.12 });
    blip({ freq: 1175, dur: 0.15, type: 'triangle', gain: 0.46, delay: 0.1 });
    blip({ freq: 2350, dur: 0.08, type: 'sine', gain: 0.14, delay: 0.1 });
  },
  /* GO! (0091): a bright horn that LIFTS (three quick rising notes and a held one, shorter than the "Finished!" fanfare, which falls), with the third beep under it. */
  goHorn(){
    const c = ctx(), t0 = c.currentTime + 0.01;
    [[72, 0, 0.1], [76, 0.08, 0.1], [79, 0.16, 0.1], [84, 0.24, 0.55]].forEach(([m, d, dur]) => {
      const t = t0 + d, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      f.type = 'lowpass'; f.frequency.setValueAtTime(1000, t); f.frequency.linearRampToValueAtTime(3000, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.025);
      g.gain.setValueAtTime(0.4, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.15);
    });
    [84, 88, 91].forEach((m, i) => bell(m, t0 + 0.24 + i * 0.06, 0.12, 0.5, master));
    hiss({ dur: 0.3, gain: 0.14, hp: 4500, delay: 0.24 });
  },
  /* "Finished!" (0087): a short cheerful horn fanfare (three bright notes and a held one) with a bell on top. */
  finished(){
    const c = ctx(), t0 = c.currentTime + 0.01;
    [[67, 0, 0.13], [72, 0.14, 0.13], [76, 0.28, 0.13], [79, 0.42, 0.9]].forEach(([m, d, dur]) => {
      const t = t0 + d, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2600, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.03);   /* (twice as loud, owner 2026-12-03) */
      g.gain.setValueAtTime(0.4, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.15);
    });
    [79, 84, 88].forEach((m, i) => bell(m, t0 + 0.42 + i * 0.07, 0.14, 0.5, master));
    hiss({ dur: 0.35, gain: 0.16, hp: 4000, delay: 0.42 });
  },
  /* ---- the results stage (0088): the count-up, the reveal and the lettering. The levels are those of lastTick and finished (0087, doubled): loud enough over the room. ---- */
  /* One tick of the count-up (k 0..1: how far on and how hard; the stage plays them faster and harder with two numbers left). It was a drumroll of noise
     (a snare-ish hiss with a hard edge, ten a second): it grated (owner, 2026-12-08). Now a soft wooden "plink" that climbs a major pentatonic as the
     count climbs (C5 up to G6, so every tick is in key and the last one leads into the ding), with a quiet low pulse under it: no noise, a 4 ms
     attack (no click) and a quick ring. */
  drumHit(k = 0.3){
    const v = Math.max(0, Math.min(1, k)), m = COUNT_STEPS[Math.round(v * (COUNT_STEPS.length - 1))], f = 440 * Math.pow(2, (m - 69) / 12);
    countPluck(f, 0.14 + 0.1 * v, 0.11);
    countPluck(f * 2, 0.025 + 0.02 * v, 0.05);
    blip({ freq: 150, to: 95, dur: 0.08, type: 'sine', gain: 0.08 + 0.08 * v });
  },
  /* A number has stopped: a short high "ding", a little higher for each rank (rank 0 the lowest .. of - 1 the leader), the leader's a bigger bell with a shimmer. */
  countDing(rank = 0, of = 1, leader = false){
    const m = 79 + Math.round(rank * 12 / Math.max(1, of)) + rank;           /* (a step up per rank, from G5) */
    const f = 440 * Math.pow(2, (m - 69) / 12);
    blip({ freq: f, dur: 0.26, type: 'triangle', gain: leader ? 0.6 : 0.5 });
    blip({ freq: f * 2, dur: 0.16, type: 'sine', gain: 0.2 });
    if (leader){ [0, 4, 7].forEach((s, i) => bell(m + 12 + s, ctx().currentTime + i * 0.05, 0.12, 0.5, master)); hiss({ dur: 0.25, gain: 0.12, hp: 5000 }); }
  },
  /* The drumroll ends: a cymbal swell. */
  cymbal(){
    hiss({ dur: 1.1, gain: 0.19, hp: 3500, sweep: 3500 });      /* (0092: -4 dB) */
    blip({ freq: 120, to: 70, dur: 0.5, type: 'sine', gain: 0.19 });
  },
  /* The crown lands on the winner: a rubbery boing and a bright ding. */
  crownLand(){
    blip({ freq: 210, to: 520, dur: 0.2, type: 'triangle', gain: 0.28 });      /* (0092: -3 dB) */
    blip({ freq: 1568, dur: 0.4, type: 'triangle', gain: 0.32, delay: 0.08 });
    blip({ freq: 2349, dur: 0.3, type: 'sine', gain: 0.13, delay: 0.1 });
  },
  /* "Winner!" (and "It's a tie!"): the finale's own horn fanfare, brighter and a little longer, with bells and a confetti pop. */
  winnerFanfare(){
    const c = ctx(), t0 = c.currentTime + 0.01;
    [[72, 0, 0.13], [76, 0.14, 0.13], [79, 0.28, 0.13], [84, 0.42, 1.2]].forEach(([m, d, dur]) => {
      const t = t0 + d, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12);
      f.type = 'lowpass'; f.frequency.setValueAtTime(1100, t); f.frequency.linearRampToValueAtTime(3200, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.03);
      g.gain.setValueAtTime(0.4, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.15);
    });
    [84, 88, 91, 96].forEach((m, i) => bell(m, t0 + 0.42 + i * 0.07, 0.16, 0.5, master));
    hiss({ dur: 0.5, gain: 0.2, hp: 4000, delay: 0.42 });
    blip({ freq: 900, to: 300, dur: 0.12, type: 'square', gain: 0.12, delay: 0.42 });         /* (the confetti pop) */
  },
  /* "We did it!" and "Great job!": a softer cheer sting - a rising glockenspiel run and a sparkle, no horn. */
  cheer(){
    const t = ctx().currentTime + 0.01;
    [0, 4, 7, 12, 16].forEach((s, i) => bell(72 + s, t + i * 0.09, 0.11, 0.5, master));      /* (0092: -2 dB) */
    [12, 16, 19].forEach((s, i) => bell(79 + s, t + 0.45 + i * 0.06, 0.08, 0.45, master));
    hiss({ dur: 0.45, gain: 0.095, hp: 5500, delay: 0.4 });
  },
  /* The giraffe: the squeak of a twisted balloon, twice. */
  squeak(){
    const c = ctx();
    [0, 0.22].forEach(d => {
      const t = c.currentTime + d, o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), w = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(850, t); o.frequency.linearRampToValueAtTime(1350, t + 0.1);
      o.frequency.linearRampToValueAtTime(1000, t + 0.18);
      lfo.frequency.value = 28; w.gain.value = 45; lfo.connect(w); w.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(master);
      o.start(t); lfo.start(t); o.stop(t + 0.22); lfo.stop(t + 0.22);
    });
  },
  /* The elephant: a trumpeting toot that rises and wavers. */
  trumpet(){
    const c = ctx(), t = c.currentTime;
    const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), w = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.25);
    o.frequency.exponentialRampToValueAtTime(360, t + 0.7);
    lfo.frequency.value = 7; w.gain.value = 12; lfo.connect(w); w.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 2.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.45, t + 0.08);
    g.gain.setValueAtTime(0.45, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    o.connect(f); f.connect(g); g.connect(master);
    o.start(t); lfo.start(t); o.stop(t + 0.82); lfo.stop(t + 0.82);
    hiss({ dur: 0.3, gain: 0.06, hp: 1500, type: 'bandpass', q: 0.8 });
  },
  /* The elephant: two soft, round toots, like a toy horn - friendly, not a roar. */
  toot(){
    const c = ctx(), t0 = c.currentTime;
    [0, 0.26].forEach((d, k) => {
      const t = t0 + d, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'triangle';
      const base = k ? 330 : 294;
      o.frequency.setValueAtTime(base * 0.9, t); o.frequency.exponentialRampToValueAtTime(base, t + 0.08);
      f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 0.7;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.22);
    });
  },
  /* Woof woof, on the beat. */
  bark(){
    const c = ctx(), on = Math.max(0, music.grid(2) - c.currentTime);
    [on, on + SIXTEENTH * 2].forEach((d) => {
      const t = c.currentTime + d;
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(170, t + 0.14);
      f.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 1.6;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.18);
      hiss({ dur: 0.05, gain: 0.12, hp: 1200, type: 'bandpass', q: 1, delay: d });
    });
  },
  /* The giant balloon: a deep thump under the ordinary pop. */
  boom(){
    blip({ freq: 110, to: 32, dur: 0.7, type: 'sine', gain: 0.19 });      /* (0092: -10 dB, it was the loudest effect of any game's) */
    hiss({ dur: 0.45, gain: 0.11, hp: 900, type: 'lowpass', q: 0.5 });
  },
  /* A swoosh into a bright strummed chord, a step higher for each level. */
  combo(level = 1){
    hiss({ dur: 0.35, gain: 0.11, hp: 400, sweep: 5000 });      /* (0092: -2 dB) */
    const t = ctx().currentTime + 0.22, ch = music.chord().map(m => m + 12 + 2 * (level - 1));
    [...ch, ch[0] + 12].forEach((m, i) => pluck(m, t + i * 0.018, { kind: 'lead', gain: 0.24, verb: 0.25, dest: master }));
    bell(ch[0] + 24, t + 0.08, 0.065, 0.4, master);
  },
  slice(){ hiss({ dur: 0.2, gain: 0.3, hp: 700, sweep: 5200 }); },
  /* Something huge, far off, taking a step: felt more than heard. */
  farStep(k = 1){ blip({ freq: 64, to: 30, dur: 0.6, type: 'sine', gain: 0.4 * k }); hiss({ dur: 0.35, gain: 0.07 * k, hp: 160, type: 'lowpass', q: 0.5 }); },
  thud(){ blip({ freq: 180, to: 60, dur: 0.22, type: 'sine', gain: 0.42 });
          hiss({ dur: 0.1, gain: 0.18, hp: 220 }); },
  buzz(){ blip({ freq: 160, to: 90, dur: 0.3, type: 'sawtooth', gain: 0.26 }); },
  gold(){ [0,0.07,0.14,0.21].forEach((d,i) =>
            blip({ freq: 660 * Math.pow(2, i/4), dur: 0.2, type:'triangle', gain:0.28, delay:d })); },
  fanfare(){ [0,4,7,12].forEach((s,i) =>
               blip({ freq: 392 * Math.pow(2, s/12), dur: 0.5, type:'triangle',
                      gain: 0.26, delay: i * 0.1 })); },
  lose(){ [0,-2,-5].forEach((s,i) =>
            blip({ freq: 330 * Math.pow(2, s/12), dur: 0.42, type:'sawtooth',
                   gain:0.2, delay:i*0.13 })); },
  whoosh(){ hiss({ dur: 0.3, gain: 0.18, hp: 300, sweep: 2600 }); },
  /* Ninja Course (0103): a pull up the cardboard wall: a dull, short thump (k: how hard). */
  thump(k = 1){ blip({ freq: 150, to: 68, dur: 0.14, type: 'sine', gain: 0.34 * k }); hiss({ dur: 0.07, gain: 0.12 * k, hp: 700, type: 'bandpass', q: 0.8 }); },
  /* ...the pool noodle on the laundry line, whooshing over a ducked head: a soft, foamy swish. */
  noodle(k = 1){ hiss({ dur: 0.28, gain: 0.9 * k, hp: 450, sweep: 1500, type: 'bandpass', q: 1.1 }); blip({ freq: 260, to: 170, dur: 0.2, type: 'triangle', gain: 0.1 * k }); },
  /* ...the sprinkler bursting on: a long wet hiss with a few quick ticks of the arm turning. */
  sprinkler(){ hiss({ dur: 0.8, gain: 0.065, hp: 2600, type: 'bandpass', q: 0.6 }); hiss({ dur: 0.6, gain: 0.032, hp: 1200, sweep: 2600, type: 'bandpass', q: 0.7, delay: 0.05 }); [0.1, 0.22, 0.34].forEach(d => blip({ freq: 420, to: 330, dur: 0.05, type: 'square', gain: 0.012, delay: d })); },
  /* Rocket Race's engines heating up before a freeze: a hot sizzle that swells and climbs for `dur` seconds, with crackles that come faster, and a thin rising whine. */
  sizzle(dur = 2){
    const c = ctx(), t = c.currentTime, s = noise(), f = c.createBiquadFilter(), g = c.createGain();
    s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(6500, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + dur * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.1);
    for (let i = 0; i < 12; i++){ const u = Math.pow(i / 12, 1.6); hiss({ dur: 0.025, gain: 0.005 + 0.01 * u, hp: 3500 + 2500 * u, type: 'bandpass', q: 2, delay: dur * (0.1 + 0.85 * u) }); }
    blip({ freq: 520, to: 1500, dur, type: 'triangle', gain: 0.002 });
  },
  /* ...and cooling down in the freeze: a long soft steam hiss that falls away, with two tiny cold chimes (k 0..1, how loud). */
  coolHiss(k = 1){
    const v = Math.max(0, Math.min(1, k));
    hiss({ dur: 1.2, gain: 0.045 * v, hp: 4200, sweep: -2200, type: 'bandpass', q: 0.7 }); hiss({ dur: 0.7, gain: 0.025 * v, hp: 1500, sweep: 1200, type: 'bandpass', q: 0.8 });
    [1568, 2093].forEach((f, i) => blip({ freq: f, dur: 0.5, type: 'sine', gain: 0.007 * v, delay: 0.12 + i * 0.11 }));
  },
  /* A hand swept quickly through the air (toolbox/handfeel.js; k: 0 a brisk move .. 1 a very fast one): a soft, breathy whoosh, much quieter than a game's own sounds. The caller keeps a cooldown. */
  handWhoosh(k = 0){ const v = Math.max(0, Math.min(1, k)); hiss({ dur: 0.26, gain: 0.14 + 0.24 * v, hp: 350, sweep: 1400, type: 'bandpass', q: 0.9 }); },      /* (0092: +10 dB: it was far below every other effect) */
  /* A hand held on a target: a soft tone that climbs as the ring fills (k: 0 at the start .. 1 when it is picked). Call it a few times a second. */
  rise(k = 0){ const f = 330 * Math.pow(2, Math.max(0, Math.min(1, k)) * 1.5); blip({ freq: f, dur: 0.14, type: 'sine', gain: 0.07 }); blip({ freq: f * 2, dur: 0.1, type: 'sine', gain: 0.02 }); },
  /* The countdown before a made game starts: a short even beep, a longer higher one on the last. */
  count(last = false){ blip({ freq: last ? 880 : 587, dur: last ? 0.34 : 0.16, type: 'triangle', gain: 0.16 }); },
  /* Last Known Position's fights: a hit landing on metal, a shot, and a robot
     bursting into scrap. */
  clank(){ blip({ freq: 980, to: 640, dur: 0.09, type: 'square', gain: 0.08 }); hiss({ dur: 0.08, gain: 0.1, hp: 2500 }); },
  /* Something big winding up to hit: a rising growl. */
  windup(){ blip({ freq: 160, to: 420, dur: 0.7, type: 'sawtooth', gain: 0.08 }); },
  zap(){ blip({ freq: 1400, to: 300, dur: 0.18, type: 'square', gain: 0.07 }); hiss({ dur: 0.12, gain: 0.06, hp: 3000 }); },
  /* Leaves swished along the grass: a short, dry rustle. */
  rustle(){ hiss({ dur: 0.18 + Math.random() * 0.1, gain: 0.07, hp: 2400 + Math.random() * 1500, type: 'bandpass', q: 0.7 }); },
  /* ---- Leaf Pile (a sweep through the leaves, leaves landing, the gust, a golden leaf, the squirrel, the jump) ---- */
  /* A sweep through the leaves: dry leaves crunching (leafCrunch, below) - n leaves pushed at once (1 to 12 or so) and the hand's speed (0..1): longer, denser,
     a little lower and louder the bigger the sweep. (2026-12-07: was filtered noise hisses, which the owner found too fake.) */
  leafSweep(n = 1, speed = 0.5){
    const big = Math.max(0, Math.min(1, (n - 1) / 9)), v = Math.max(0, Math.min(1, speed));
    leafCrunch({ dur: 0.16 + big * 0.2 + v * 0.05, rate: 110 + big * 260 + v * 60, gain: 0.15 + 0.1 * big + 0.05 * v, low: big });
  },
  /* A leaf landing on the pile: a small soft thud and a few crisp crackles; k 0..1 is how big the pile is (a bigger pile thuds lower). */
  leafLand(k = 0.3){
    blip({ freq: 210 - 80 * Math.max(0, Math.min(1, k)), to: 90, dur: 0.1, type: 'sine', gain: 0.1 });
    leafCrunch({ dur: 0.07, rate: 160, gain: 0.14, low: 0.2 });
  },
  /* The gust: a long soft whoosh that swells and fades, and a high whistle of wind. */
  gust(){
    hiss({ dur: 2.2, gain: 0.1, hp: 350, sweep: 1500, type: 'bandpass', q: 0.5 });
    hiss({ dur: 1.6, gain: 0.05, hp: 1100, sweep: -500, type: 'bandpass', q: 0.9, delay: 0.5 });
  },
  /* A golden leaf swept in: a bright little run of bells with a shimmer. */
  golden(){
    const t = ctx().currentTime + 0.01;
    [0, 4, 7, 12, 16].forEach((s, i) => bell(84 + s, t + i * 0.06, 0.06, 0.6, master));
    hiss({ dur: 0.35, gain: 0.04, hp: 5000, sweep: 1500, type: 'bandpass', q: 1.4, delay: 0.05 });
  },
  /* A golden leaf coming down: a soft twinkle. */
  goldenAppears(){ const t = ctx().currentTime + 0.01; [0, 7, 12].forEach((s, i) => bell(88 + s, t + i * 0.1, 0.07, 0.6, master)); },      /* (0092: +5 dB) */
  /* The squirrel: a quick chatter of high chirps and a scamper. */
  chitter(){
    for (let i = 0; i < 5; i++) blip({ freq: 1500 + (i % 2) * 380, to: 1100, dur: 0.05, type: 'square', gain: 0.035, delay: i * 0.07 });
    for (let i = 0; i < 6; i++) hiss({ dur: 0.04, gain: 0.05, hp: 1800, type: 'bandpass', q: 1, delay: 0.05 + i * 0.11 });
  },
  /* The pile bursting: a big whoosh, a crunch and a bright run of bells. */
  leafBurst(){
    hiss({ dur: 0.7, gain: 0.2, hp: 300, sweep: 2800 });
    hiss({ dur: 0.35, gain: 0.16, hp: 1500, sweep: -700, type: 'bandpass', q: 0.7 });
    blip({ freq: 150, to: 60, dur: 0.3, type: 'sine', gain: 0.3 });
    const t = ctx().currentTime + 0.05;
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => bell(74 + s, t + i * 0.07, 0.06, 0.5, master));
  },
  /* A big sleepy bear, grumbling: a low, rumbly "hrrmmph", down. */
  grumble(){ blip({ freq: 120, to: 70, dur: 0.55, type: 'sawtooth', gain: 0.12 }); blip({ freq: 95, to: 60, dur: 0.6, type: 'sine', gain: 0.22, delay: 0.05 }); hiss({ dur: 0.4, gain: 0.05, hp: 300, type: 'lowpass', q: 0.6 }); },
  /* Snoring, softly: a slow rasp in, a whistle out. */
  snore(){ hiss({ dur: 0.7, gain: 0.05, hp: 250, type: 'lowpass', q: 0.8 }); blip({ freq: 700, to: 900, dur: 0.35, type: 'sine', gain: 0.03, delay: 0.75 }); },
  /* Falling asleep: a sleepy slide down. */
  yawn(){ blip({ freq: 520, to: 260, dur: 0.6, type: 'sine', gain: 0.11 }); blip({ freq: 390, to: 200, dur: 0.5, type: 'sine', gain: 0.065, delay: 0.25 }); },      /* (0092: -2 dB) */
  scrap(){ hiss({ dur: 0.45, gain: 0.26, hp: 200, sweep: -150 }); blip({ freq: 140, to: 40, dur: 0.3, type: 'sawtooth', gain: 0.16 }); },
  /* A war drum: the monsters are coming. The last beat is the big one. */
  drum(big = false){
    blip({ freq: big ? 110 : 95, to: 50, dur: big ? 0.5 : 0.32, type: 'sine', gain: big ? 0.6 : 0.45 });
    hiss({ dur: 0.12, gain: big ? 0.22 : 0.14, hp: 260, type: 'lowpass', q: 0.7 });
  },
  /* Hopped clean over something: a swish up and a bright ping. */
  dodge(){
    hiss({ dur: 0.22, gain: 0.16, hp: 500, sweep: 4000 });
    blip({ freq: 700, to: 1600, dur: 0.18, type: 'triangle', gain: 0.18, delay: 0.05 });
  },
  /* Getting up, cartoon style (Last Known Position's opening). "Hm?" - a
     little two-note query, looking yourself over. */
  hmm(){ blip({ freq: 440, to: 520, dur: 0.11, type: 'triangle', gain: 0.13 }); blip({ freq: 560, to: 760, dur: 0.15, type: 'triangle', gain: 0.13, delay: 0.13 }); },
  /* Startled: a quick little "eep!" up, and the suit rustling as you jump. */
  startle(){ blip({ freq: 520, to: 1250, dur: 0.12, type: 'triangle', gain: 0.18 }); blip({ freq: 260, to: 620, dur: 0.1, type: 'sine', gain: 0.14 }); hiss({ dur: 0.22, gain: 0.06, hp: 1500 }); },
  /* "Hey!" - a bright little hello, up. */
  hey(){ blip({ freq: 600, to: 700, dur: 0.09, type: 'triangle', gain: 0.13 }); blip({ freq: 820, to: 1000, dur: 0.16, type: 'triangle', gain: 0.13, delay: 0.1 }); },
  /* A shrug: "dunno" - down, then up. */
  dunno(){ blip({ freq: 560, to: 430, dur: 0.14, type: 'triangle', gain: 0.12 }); blip({ freq: 430, to: 600, dur: 0.18, type: 'triangle', gain: 0.12, delay: 0.17 }); },
  /* The visor's display coming away: a soft electronic swish, down. */
  hudOff(){ blip({ freq: 1400, to: 300, dur: 0.45, type: 'sine', gain: 0.08 }); hiss({ dur: 0.4, gain: 0.04, hp: 3000, sweep: -2400 }); },
  /* A glimmerback, little and happy: a squeaky, bouncy "pip-pip!" - a little different each time. */
  chirp(k = 0){ const f = 1100 + (k % 6) * 90; blip({ freq: f, to: f * 1.45, dur: 0.07, type: 'sine', gain: 0.16 }); blip({ freq: f * 1.2, to: f * 1.7, dur: 0.08, type: 'sine', gain: 0.14, delay: 0.1 }); },      /* (0092: +5 dB) */
  /* A glimmerback calling to the herd: a soft, wobbly alien trill. */
  warble(k = 0.5){ const f = 700 + 500 * k; blip({ freq: f, to: f * 1.35, dur: 0.09, type: 'sine', gain: 0.05 }); blip({ freq: f * 1.3, to: f * 0.9, dur: 0.12, type: 'sine', gain: 0.05, delay: 0.08 }); blip({ freq: f * 1.1, to: f * 1.5, dur: 0.1, type: 'sine', gain: 0.04, delay: 0.19 }); },
  /* A pat on the suit: a soft, padded thump. */
  pat(){ blip({ freq: 210, to: 130, dur: 0.07, type: 'sine', gain: 0.22 }); hiss({ dur: 0.04, gain: 0.04, hp: 1200 }); },
  /* Springing up: a rising boing. */
  spring(k = 0){ const f = 190 * Math.pow(2, k / 12); blip({ freq: f, to: f * 4.2, dur: 0.28, type: 'triangle', gain: 0.17 }); blip({ freq: f / 2, to: f * 1.6, dur: 0.24, type: 'sine', gain: 0.11 });      /* (0092: -3 dB) */ },
  /* Ta-da: up and ready - a bright little two-note flourish. */
  tada(k = 0){ const f = 660 * Math.pow(2, k / 12); blip({ freq: f, dur: 0.1, type: 'square', gain: 0.06 }); blip({ freq: f * 1.5, dur: 0.22, type: 'square', gain: 0.06, delay: 0.1 }); blip({ freq: f * 1.5, dur: 0.22, type: 'sine', gain: 0.12, delay: 0.1 }); },
  /* A meter stopping short: uh-oh, falling. */
  uhoh(){ blip({ freq: 520, dur: 0.13, type: 'triangle', gain: 0.14 }); blip({ freq: 370, to: 340, dur: 0.24, type: 'triangle', gain: 0.14, delay: 0.17 }); },
  /* Somewhere picked to go to: a soft wooden tock. */
  pick(){ blip({ freq: 1100, to: 850, dur: 0.06, type: 'triangle', gain: 0.09 }); },
  /* The next kind of tower: click-clack. */
  flip(){ blip({ freq: 700, dur: 0.06, type: 'triangle', gain: 0.18 }); blip({ freq: 1050, dur: 0.08, type: 'triangle', gain: 0.18, delay: 0.08 }); },
  /* Got the hang of something: a little rising chime. */
  learnt(){ [0, 4, 7, 12, 16].forEach((st, i) => blip({ freq: 523 * Math.pow(2, st / 12), dur: 0.3, type: 'sine', gain: 0.16, delay: i * 0.07 })); },
  /* The console turning on: a kalimba - do, mi, sol, do - plucked as the
     four lights join into the cube; the same every time, so it becomes the
     sound of Orlis Play. */
  /* The app's intro (ui/intro/intro.js, decision 0050 "soft bloom"): a warm chord swells while the squares come together and settles as they
     land (merge, seconds from now), one soft note on the landing, and two little sparkles as the name comes in (name). */
  boot({ merge = 0.95, name = 1.6 } = {}){
    const t = ctx().currentTime + 0.02, m = Math.max(0.2, merge);
    for (const n of [60, 64, 67, 71]) tone(n, t, m + 0.9, { type: 'triangle', gain: 0.035, attack: m * 0.85, verb: 0.5, dest: master });
    kalimba(72, t + m, 0.14);
    sparkles(name + 0.05);
  },
  /* The two little sparkles of the intro's name, on their own (decision 0051: whenever a star appears). */
  sparkles(){ sparkles(0); },
  /* The weekly gifts (0106, 0107), all soft: a present floating in (a rustle and one high bell), and the burst when it opens (a pop, a rush and a rising run of bells). */
  giftIn(){ hiss({ dur: 0.3, gain: 0.035, hp: 600, sweep: 2600 }); const t = ctx().currentTime + 0.05; bell(88, t, 0.045, 0.5, master); },
  giftPop(){ blip({ freq: 220, to: 90, dur: 0.12, type: 'triangle', gain: 0.2 }); hiss({ dur: 0.5, gain: 0.1, hp: 500, sweep: 3600 }); const t = ctx().currentTime + 0.05; [0, 4, 7, 12, 16].forEach((x, i) => bell(79 + x, t + i * 0.08, 0.06, 0.6, master)); },
  /* ---- Sky Painter (the sounds of scrubbing a cover away) ---- */
  /* A hand scrubbing: a short soft rub of noise that gets brighter and a touch louder the faster the hand goes (speed 0..1). */
  scrub(speed = 0.5){
    const v = Math.max(0, Math.min(1, speed));
    hiss({ dur: 0.09 + 0.05 * (1 - v), gain: 0.06 + 0.12 * v, hp: 1100 + v * 3400, sweep: 500 + v * 900, type: 'bandpass', q: 0.7 + v * 0.5 });
  },
  /* A layer giving way: a crunch, and a sparkle on top (k 0, 1, 2: the deeper the layer, the higher the sparkle). */
  layerGone(k = 0){
    hiss({ dur: 0.13, gain: 0.17, hp: 700, sweep: -350, type: 'bandpass', q: 0.9 });      /* (0092: +3 dB) */
    blip({ freq: 190, to: 80, dur: 0.12, type: 'sine', gain: 0.23 });
    const t = ctx().currentTime + 0.04;
    [0, 4, 9].forEach((st, i) => bell(88 + 3 * Math.min(2, k) + st, t + i * 0.05, 0.056, 0.4, master));
  },
  /* A tough patch breaking: a deep crack, a pop, and a bright little run of bells. */
  patchPop(){
    blip({ freq: 240, to: 60, dur: 0.22, type: 'triangle', gain: 0.34 });
    hiss({ dur: 0.2, gain: 0.2, hp: 500, sweep: -200, type: 'bandpass', q: 0.8 });
    blip({ freq: 700, to: 180, dur: 0.1, type: 'sine', gain: 0.2, delay: 0.02 });
    const t = ctx().currentTime + 0.1;
    [0, 4, 7, 12].forEach((st, i) => bell(79 + st, t + i * 0.06, 0.06, 0.5, master));
  },
  /* A little train getting going: choo, choo and a toot. */
  choo(){
    [0, 0.2, 0.4, 0.55].forEach((d, i) => hiss({ dur: 0.12, gain: 0.1 - i * 0.012, hp: 900, sweep: -500, type: 'bandpass', q: 0.8, delay: d }));
    blip({ freq: 520, dur: 0.3, type: 'triangle', gain: 0.1, delay: 0.7 }); blip({ freq: 660, dur: 0.3, type: 'triangle', gain: 0.07, delay: 0.7 });
  },
  /* An owl: hoo, hoo. */
  hoot(){
    for (const d of [0, 0.38]){ blip({ freq: 330, to: 290, dur: 0.3, type: 'sine', gain: 0.18, delay: d }); blip({ freq: 495, to: 430, dur: 0.28, type: 'sine', gain: 0.04, delay: d }); }
  },
  happy(){ const t = ctx().currentTime + 0.02; bell(79, t, 0.05, 0.5, master); bell(86, t + 0.12, 0.04, 0.5, master); },
  /* Moving along the shelf. */
  nav(){ blip({ freq: 520, to: 640, dur: 0.07, type: 'sine', gain: 0.1 }); hiss({ dur: 0.08, gain: 0.03, hp: 2400 }); },
  /* Into a game, or a choice made. */
  select(){ blip({ freq: 660, dur: 0.1, type: 'triangle', gain: 0.16 }); blip({ freq: 990, dur: 0.16, type: 'triangle', gain: 0.14, delay: 0.07 }); hiss({ dur: 0.4, gain: 0.08, hp: 400, sweep: 3000 }); },
  /* Back out again. */
  back(){ blip({ freq: 700, to: 420, dur: 0.14, type: 'triangle', gain: 0.12 }); },
  /* A pennant flying up at the end, each a step higher. */
  pennant(k = 0){ const st = PENT[k % 5] + 12 * Math.floor(k / 5 % 3); blip({ freq: 392 * Math.pow(2, st / 12), dur: 0.22, type: 'triangle', gain: 0.16 }); }
};

/* ---------- music ----------
   A cozy acoustic song in C: ukulele, a plucked bass, a whistled tune, and
   hand percussion. The strings are Karplus-Strong - a burst of noise fed
   round a delay line one string-length long, softened a little each time
   round - which is how a plucked string actually behaves, and why it sounds
   like wood and nylon rather than a beeping chip.

   The song runs verse, chorus, verse, chorus, bridge, chorus, about a
   minute and a half before it comes round. A look-ahead scheduler books
   notes against the audio clock, so the beat holds when a frame stalls.

   intensity (0..1) decides who is playing, and how loud. A round opens on
   quiet fingerpicking; strumming and bass join, then shaker, the tune, finger
   snaps, the cajon, a whistle, tambourine and glockenspiel, roughly a layer a
   minute; the storm doubles the strumming and moves everything up a whole
   tone. Events lay their own parts on top: glockenspiel and a marching snare
   for the parade, bells and fingerpicking for slow motion. */
const BPM = 104, SIXTEENTH = 60 / BPM / 4;

/* Ukulele shapes in its re-entrant GCEA tuning, listed in the order a down
   strum meets the strings; a bass root; and the triad pops are drawn from. */
const CH = {
  C:  { uke: [67, 60, 64, 72], root: 36, tri: [60, 64, 67] },
  G:  { uke: [67, 62, 67, 71], root: 43, tri: [55, 59, 62] },
  Am: { uke: [69, 60, 64, 69], root: 45, tri: [57, 60, 64] },
  F:  { uke: [69, 60, 65, 69], root: 41, tri: [53, 57, 60] },
  Em: { uke: [67, 64, 67, 71], root: 40, tri: [52, 55, 59] }
};

/* [sixteenth, midi note, length in sixteenths], one row per bar. */
const SECTIONS = {
  /* Verse. */
  A: { chords: ['C', 'G', 'Am', 'F', 'C', 'G', 'Am', 'F'], melody: [
    [[0,76,2],[2,76,1],[3,79,3],[6,81,2],[8,79,2],[10,76,2],[12,72,2],[14,74,2]],
    [[0,74,2],[2,74,1],[3,79,3],[6,79,2],[8,83,2],[10,81,2],[12,79,4]],
    [[0,76,2],[2,76,1],[3,81,3],[6,84,2],[8,83,2],[10,81,2],[12,79,2],[14,76,2]],
    [[0,77,2],[2,77,1],[3,76,3],[6,74,2],[8,72,4],[12,74,4]],
    [[0,84,3],[3,84,3],[6,83,2],[8,84,2],[10,79,2],[12,76,4]],
    [[0,83,3],[3,83,3],[6,81,2],[8,79,2],[10,74,2],[12,79,4]],
    [[0,81,2],[2,84,2],[4,88,2],[6,86,2],[8,84,2],[10,81,2],[12,84,4]],
    [[0,81,2],[2,79,2],[4,77,2],[6,76,2],[8,74,2],[10,76,2],[12,79,2],[14,83,2]]
  ] },
  /* Chorus: long notes reaching up. */
  B: { chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'], melody: [
    [[0,81,4],[4,84,4],[8,81,2],[10,79,2],[12,77,4]],
    [[0,79,4],[4,83,4],[8,86,4],[12,83,4]],
    [[0,79,3],[3,76,3],[6,79,2],[8,83,4],[12,79,4]],
    [[0,81,6],[6,79,2],[8,76,4],[12,72,4]],
    [[0,77,2],[2,81,2],[4,84,4],[8,86,2],[10,84,2],[12,81,4]],
    [[0,83,4],[4,86,4],[8,91,4],[12,88,4]],
    [[0,88,6],[6,86,2],[8,84,4],[12,79,4]],
    [[0,84,8],[12,79,2],[14,83,2]]
  ] },
  /* Bridge: call and answer. */
  C: { chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'G'], melody: [
    [[0,76,2],[2,81,2],[4,84,6],[12,83,2],[14,81,2]],
    [[0,77,4],[4,81,4],[8,77,8]],
    [[0,79,2],[2,84,2],[4,88,6],[12,86,2],[14,84,2]],
    [[0,83,8],[8,79,8]],
    [[0,81,2],[2,84,2],[4,88,4],[8,86,2],[10,84,2],[12,81,4]],
    [[0,81,4],[4,84,4],[8,89,8]],
    [[0,86,4],[4,83,4],[8,79,4],[12,83,4]],
    [[0,86,6],[8,83,2],[10,86,2],[12,91,4]]
  ] }
};
const SONG = ['A', 'B', 'A', 'B', 'C', 'B'];
const STEPS = SONG.length * 8 * 16;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

let loopTimer = null, nextT = 0, pos = 0, intensity = 0;
let key = 0, dreamUntil = 0, paradeUntil = 0;

function at(p){
  const sec = SECTIONS[SONG[Math.floor(p / 128) % SONG.length]], bar = Math.floor(p / 16) % 8;
  return { sec, bar, s: p % 16, ch: CH[sec.chords[bar]] };
}

/* ---- plucked strings ---- */

/* loss: how much is kept each trip round the string - higher rings longer.
   soft: how hard the excitation is smoothed - a thumb rather than a pick. */
const STRINGS = {
  uke:  { secs: 1.6, loss: 0.996, soft: 0.5 },
  lead: { secs: 1.6, loss: 0.998, soft: 0.65 },
  bass: { secs: 1.6, loss: 0.998, soft: 0.2 }
};
const strings = new Map();

function stringBuffer(m, kind){
  const id = kind + m;
  if (strings.has(id)) return strings.get(id);
  const spec = STRINGS[kind], sr = AC.sampleRate;
  const n = Math.floor(sr * spec.secs), buf = AC.createBuffer(1, n, sr), d = buf.getChannelData(0);
  /* The averaging below adds half a sample of delay, so take it off here. */
  const N = Math.max(2, Math.round(sr / mtof(m) - 0.5)), line = new Float32Array(N);
  let lp = 0, mean = 0;
  for (let i = 0; i < N; i++){ lp += (Math.random() * 2 - 1 - lp) * spec.soft; line[i] = lp; mean += lp; }
  mean /= N;
  for (let i = 0; i < N; i++) line[i] -= mean;
  let i = 0, peak = 1e-6;
  for (let k = 0; k < n; k++){
    const a = line[i], b = line[i + 1 === N ? 0 : i + 1];
    d[k] = a;
    line[i] = spec.loss * (a + b) * 0.5;
    if (Math.abs(a) > peak) peak = Math.abs(a);
    i = i + 1 === N ? 0 : i + 1;
  }
  const tail = Math.min(800, n >> 2);
  for (let k = 0; k < n; k++) d[k] = d[k] / peak * (k > n - tail ? (n - k) / tail : 1);
  strings.set(id, buf);
  return buf;
}

function pluck(m, t, { kind = 'uke', gain = 0.2, dur = 0, verb = 0.15, dest = null } = {}){
  const c = ctx();
  const src = c.createBufferSource(), g = c.createGain();
  src.buffer = stringBuffer(m, kind);
  g.gain.setValueAtTime(gain, t);
  /* A hand coming down on the strings, for the shorter bass notes. */
  if (dur){ g.gain.setValueAtTime(gain, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08); }
  src.connect(g); g.connect(dest || ukeBus);
  if (verb){ const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(reverbIn); }
  src.start(t); src.stop(t + (dur ? dur + 0.1 : STRINGS[kind].secs));
}

/* A strum is the four strings a few milliseconds apart; an up-strum meets
   them the other way round, lighter, and often misses the bottom string. */
function strum(ch, t, up, vel){
  const order = up ? [3, 2, 1] : [0, 1, 2, 3], gap = up ? 0.011 : 0.016;
  order.forEach((s, k) => pluck(ch.uke[s] + key, t + k * gap,
    { gain: vel * (up ? 0.6 : 1) * (0.85 + Math.random() * 0.3), verb: 0.12 }));
}

/* the intro's two sparkles: two high bells a hair apart (delay: seconds from now) */
function sparkles(delay = 0){
  const t = ctx().currentTime + 0.02 + delay;
  bell(91, t, 0.05, 0.6, master); bell(96, t + 0.15, 0.04, 0.6, master);
}

function bell(m, t, gain = 0.05, verb = 0.5, dest = null){
  tone(m, t, 1.4, { type: 'sine', gain, attack: 0.003, verb, dest });
  tone(m + 19, t, 0.4, { type: 'sine', gain: gain * 0.2, attack: 0.002, verb, dest });
}

/* A whistled note: sine, a slightly slow breath in, and a gentle wobble. */
function whistle(m, t, dur, gain){
  const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), depth = AC.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(mtof(m), t);
  lfo.frequency.value = 5.2; depth.gain.value = mtof(m) * 0.008;
  lfo.connect(depth); depth.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.06);
  g.gain.setValueAtTime(gain, t + Math.max(0.06, dur * 0.7));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
  o.connect(g); g.connect(musicGain);
  const v = AC.createGain(); v.gain.value = 0.35; g.connect(v); v.connect(reverbIn);
  o.start(t); lfo.start(t); o.stop(t + dur + 0.1); lfo.stop(t + dur + 0.1);
}

function tone(m, t, dur, { type = 'sine', gain = 0.1, attack = 0.008, verb = 0, dest = null } = {}){
  const o = ctx().createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(mtof(m), t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || musicGain);
  if (verb){ const v = AC.createGain(); v.gain.value = verb; g.connect(v); v.connect(reverbIn); }
  o.start(t); o.stop(t + dur + 0.02);
}

/* ---- hand percussion ---- */

function noiseHit(t, { dur, gain, freq, type = 'bandpass', q = 1, verb = 0 }){
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuffer(); s.loop = true;
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(musicGain);
  if (verb){ const v = AC.createGain(); v.gain.value = verb; g.connect(v); v.connect(reverbIn); }
  s.start(t); s.stop(t + dur + 0.02);
}
const shaker = (t, g) => noiseHit(t, { dur: 0.05, gain: g, freq: 6500, q: 0.8 });
const snap = (t) => noiseHit(t, { dur: 0.03, gain: 0.32, freq: 2600, q: 4, verb: 0.25 });
const tambourine = (t, g) => { for (const d of [0, 0.012, 0.03]) noiseHit(t + d, { dur: 0.09, gain: g, freq: 8000, type: 'highpass' }); };

/* The cajon: a wooden box, low thump in the middle and a slap at the edge. */
function cajonLow(t){
  const o = AC.createOscillator(), g = AC.createGain();
  o.frequency.setValueAtTime(100, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
  g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.22);
  noiseHit(t, { dur: 0.05, gain: 0.12, freq: 400, type: 'lowpass' });
}
function cajonSlap(t, gain = 0.24){
  noiseHit(t, { dur: 0.1, gain, freq: 1900, q: 0.7, verb: 0.15 });
  tone(57, t, 0.06, { type: 'triangle', gain: gain * 0.4 });
}
function clap(t){
  for (const d of [0, 0.011, 0.023]) noiseHit(t + d, { dur: 0.03, gain: 0.24, freq: 1150, q: 1.2 });
  noiseHit(t + 0.03, { dur: 0.18, gain: 0.1, freq: 1150, q: 0.8, verb: 0.3 });
}

/* Strum pattern, on sixteenths: down, down-up, up-down-up. */
const STRUM = { 0: 'D', 4: 'D', 6: 'U', 10: 'U', 12: 'D', 14: 'U' };
/* Fingerpicking, on eighths: thumb on the C string, then up and across. */
const PICK = [1, 2, 3, 2, 0, 2, 3, 2];

function play(p, t){
  const { sec, bar, s, ch } = at(p), I = intensity;
  const dream = t < dreamUntil, parade = t < paradeUntil;
  const melody = sec.melody[bar].filter(([st]) => st === s);

  /* A very soft warm bed under it all. */
  if (s === 0 && I > 0.08) ch.tri.forEach(m => tone(m + key, t, SIXTEENTH * 16, { gain: 0.012, attack: 0.5, verb: 0.3 }));

  if (dream){
    /* Slow motion: fingerpicking at half the pace, bells, nothing else. */
    if (s % 4 === 0) pluck(ch.uke[PICK[s / 2]] + key, t, { gain: 0.2, verb: 0.4 });
    if (s % 8 === 0) pluck(ch.root + key, t, { kind: 'bass', gain: 0.35, dur: SIXTEENTH * 7 });
    for (const [, m] of melody) bell(m + key + 12, t, 0.045, 0.6);
    return;
  }

  /* Ukulele: fingerpicked while it's quiet, strummed once it gets going,
     double-time in the storm. */
  if (I < 0.25){
    if (s % 2 === 0) pluck(ch.uke[PICK[s / 2]] + key, t, { gain: 0.3, verb: 0.25 });
  } else if (I >= 0.97){
    strum(ch, t, s % 2 === 1, s % 4 === 0 ? 0.24 : 0.16);
  } else if (STRUM[s]){
    strum(ch, t, STRUM[s] === 'U', s % 4 === 0 ? 0.22 : 0.17);
  }

  /* Bass: roots on one and three, then a walking bounce. */
  if (I >= 0.12){
    const bounce = I >= 0.45 ? [0, 6, 8, 14] : [0, 8];
    if (bounce.includes(s)){
      const m = ch.root + key + (s === 6 || s === 14 ? 7 : 0);
      pluck(m, t, { kind: 'bass', gain: 0.42, dur: SIXTEENTH * (s % 8 === 0 ? 5 : 2), verb: 0.05 });
    }
  }

  if (I >= 0.3 && (s % 2 === 0 || I >= 0.7)) shaker(t, s % 4 === 2 ? 0.05 : 0.025);

  if (I >= 0.5 && I < 0.55 && (s === 4 || s === 12)) snap(t);
  if (I >= 0.55){
    if (s === 0 || s === 8 || s === 7) cajonLow(t);
    if (s === 4 || s === 12) cajonSlap(t);
    if (bar === 7 && s >= 12) cajonSlap(t, 0.12);
  }
  if (I >= 0.75 && (s === 4 || s === 12 || s % 4 === 2)) tambourine(t, s % 4 === 2 ? 0.025 : 0.04);
  if (I >= 0.97 && (s === 4 || s === 12)) clap(t);

  /* The tune: picked on the ukulele, whistled along with later, a
     glockenspiel sparkle on top near the end - and always for the parade. */
  if (I >= 0.4 || parade) for (const [, m, len] of melody){
    const dur = SIXTEENTH * len * 0.95;
    pluck(m + key, t, { kind: 'lead', gain: 0.3, verb: 0.2, dest: musicGain });
    if (I >= 0.65) whistle(m + key, t, dur, 0.05);
    if (I >= 0.85 || parade) bell(m + key + 12, t, 0.035, 0.3);
  }

  /* The parade's marching snare. */
  if (parade && [0, 2, 3, 4, 6, 8, 10, 11, 12, 14].includes(s)) cajonSlap(t, s % 4 === 0 ? 0.2 : 0.09);
}

function schedule(){
  if (!AC) return;
  /* After a long stall (a backgrounded tab) skip ahead rather than firing a
     burst of overdue notes all at once. */
  if (nextT < AC.currentTime - 0.2) nextT = AC.currentTime + 0.05;
  while (nextT < AC.currentTime + 0.12){
    /* Key changes wait for the start of a four-bar phrase. */
    if (pos % 64 === 0) key = intensity >= 0.97 ? 2 : 0;
    play(pos, nextT);
    nextT += SIXTEENTH;
    pos = (pos + 1) % STEPS;
  }
}

const band = {
  start(){
    if (loopTimer) return;
    ctx();
    /* Build every string up front: a few dozen short buffers, cheaper now
       than as a hitch the first time each note is needed. */
    for (const c of Object.values(CH)){
      for (const k of [0, 2]){
        c.uke.forEach(m => stringBuffer(m + k, 'uke'));
        stringBuffer(c.root + k, 'bass'); stringBuffer(c.root + k + 7, 'bass');
      }
    }
    for (const sec of Object.values(SECTIONS))
      for (const row of sec.melody) for (const [, m] of row) for (const k of [0, 2]) stringBuffer(m + k, 'lead');
    nextT = AC.currentTime + 0.05;
    loopTimer = setInterval(schedule, 25);
  },
  stop(){ clearInterval(loopTimer); loopTimer = null; },
  /* Louder as well as fuller: the opening is meant to be quiet. */
  intensity(v){
    v = Math.max(0, Math.min(1, v));
    if (AC && musicGain && Math.abs(v - intensity) > 0.005)
      musicGain.gain.setTargetAtTime(0.6 * (0.45 + 0.55 * v), AC.currentTime, 0.8);
    intensity = v;
  },

  /* The next point on the song's grid, every `div` sixteenths, so a sound
     can land on the beat. Now, if the music isn't running. */
  grid(div = 1){
    if (!AC) return 0;
    const now = AC.currentTime + 0.004;
    if (!loopTimer) return now;
    const step = SIXTEENTH * div, base = nextT - (pos % div) * SIXTEENTH;
    return base + Math.ceil((now - base) / step) * step;
  },
  /* The triad sounding now, as MIDI notes in the current key. */
  chord(){ return at((pos + STEPS - 1) % STEPS).ch.tri.map(m => m + key); },

  /* Slow motion: percussion out, bells in, the top end softened, all of it
     booked on the audio clock so it ends itself even if the round does
     first. */
  dream(secs){
    if (!AC) return;
    const t = AC.currentTime, f = musicFilter.frequency;
    dreamUntil = t + secs;
    f.cancelScheduledValues(t);
    f.setValueAtTime(f.value, t);
    f.exponentialRampToValueAtTime(2400, t + 0.4);
    f.setValueAtTime(2400, t + secs);
    f.exponentialRampToValueAtTime(20000, t + secs + 0.5);
  },
  parade(secs){ if (AC) paradeUntil = AC.currentTime + secs; }
};

/* A game's own music (a game says music: 'action'): Last Known Position's
   tense track (action.js), booked a little ahead like the band, played
   whatever's in the music folder. */
const OWN = { action: createAction };
let own = null, ownTimer = null, ownGain = null, ownI = -1;
const ownBand = {
  start(kind){
    if (ownTimer) return;
    ctx();
    if (!own || own.kind !== kind){
      ownGain = AC.createGain(); ownGain.connect(master);
      own = OWN[kind](AC, ownGain); own.kind = kind;
    }
    own.reset();
    ownGain.gain.setValueAtTime(0.5 * (0.6 + 0.4 * Math.max(0, ownI)), AC.currentTime);
    ownTimer = setInterval(() => own.book(AC.currentTime + 0.12, ownI), 25);
  },
  stop(){
    clearInterval(ownTimer); ownTimer = null;
    if (ownGain && AC){ const t = AC.currentTime; ownGain.gain.cancelScheduledValues(t); ownGain.gain.setValueAtTime(ownGain.gain.value, t); ownGain.gain.linearRampToValueAtTime(0, t + 0.6); }
  },
  /* Below 0: the opening's mood, no beat (action.js); -2: silent. */
  intensity(v){
    ownI = Math.max(-2, Math.min(1, v));
    if (AC && ownGain && ownTimer) ownGain.gain.setTargetAtTime(0.5 * (0.6 + 0.4 * Math.max(0, ownI)), AC.currentTime, 0.8);
  },
  get on(){ return !!ownTimer; }
};

/* What the rest of the game talks to. With songs in the music folder it
   plays those - straight through, building in volume across a round, slowed
   like a tape for slow motion - and otherwise the generated band above. */
/* Home-screen ambience: slow, soft chords drifting under the menus, with a
   bell now and then - there, but never asking for attention. Quiet until
   lift() is asked for a moment. */
let ambT = null, ambStep = 0, ambLift = 0;
const AMB = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
/* Music is off for now: Orlis's own songs are on their way (five of them), and until they arrive there is no music anywhere - not the
   home screen's drifting chords, not a game's band. Sounds (pops, chimes, voices) are untouched. Turn it back on here. */
export const MUSIC = { on: false };

export const ambience = {
  start(){
    if (!MUSIC.on || ambT) return;
    ctx();
    const play = () => {
      if (!AC || state.muted) return;
      const t = AC.currentTime + 0.05, ch = AMB[ambStep++ % AMB.length], g = 0.018 + 0.02 * ambLift;
      ch.forEach((m, i) => tone(m - 12 + (i ? 12 : 0), t + i * 0.12, 4.2, { type: 'sine', gain: g, attack: 0.9, verb: 0.5, dest: master }));
      if (ambStep % 2) bell(ch[ambStep % 3] + 24, t + 1.2, 0.02 + 0.02 * ambLift, 0.6, master);
      ambLift = Math.max(0, ambLift - 0.5);
    };
    play(); ambT = setInterval(play, 3200);
  },
  stop(){ clearInterval(ambT); ambT = null; },
  lift(){ ambLift = 1; }
};

export const music = {
  start(kind = null){
    if (!MUSIC.on) return;
    /* A game with music of its own plays that. */
    if (kind && OWN[kind]){ ownBand.start(kind); return; }
    /* Quiet from the first note, rather than starting loud and sinking. */
    if (songs.available){ songs.setVolume(state.vol, state.muted); songs.level(0.3); songs.start(); }
    else band.start();
  },
  /* Fades the song out; the generated band just stops booking notes. */
  stop(){ songs.stop(1.2); band.stop(); ownBand.stop(); songPlayer.stop(); this.hold(false); },
  /* Stops the music dead, mid-note (on) - for freeze dance - and brings it
     straight back (off). The song carries on underneath, silent. */
  hold(on){
    held = !!on;
    if (AC && holdGain) holdGain.gain.setTargetAtTime(held ? 0 : 1, AC.currentTime, held ? 0.015 : 0.04);
    for (const s of [songs, songPlayer]) s.setVolume(held ? 0 : state.vol, state.muted);
  },
  get held(){ return held; },
  /* A song starts a round quietly - about 40% - and swells with the round
     to full volume for the balloon storm, the same arc the generated band
     follows by adding instruments. */
  intensity(v){
    if (ownBand.on) ownBand.intensity(v);
    else if (songs.available) songs.level(0.3 + 0.7 * v);
    else band.intensity(v);
  },
  grid(div){ return band.grid(div); },
  chord(){ return band.chord(); },
  dream(secs){ if (songs.available) songs.slow(secs); else band.dream(secs); },
  parade(secs){ band.parade(secs); },
  get songs(){ return songs.available; },
  /* The <audio> element playing now, if any: a handle for checks. */
  get track(){ return songs.current; }
};

export const audio = {
  get volume(){ return state.vol; },
  get muted(){ return state.muted; },
  setVolume(v){ state.vol = Math.max(0, Math.min(1, v)); if (master) master.gain.value = state.muted ? 0 : state.vol; songs.setVolume(state.vol, state.muted); songPlayer.setVolume(state.vol, state.muted); save(); },
  toggleMute(){ state.muted = !state.muted; if (master) master.gain.value = state.muted ? 0 : state.vol; songs.setVolume(state.vol, state.muted); songPlayer.setVolume(state.vol, state.muted); save(); return state.muted; },
  resume(){ ctx(); },
  /* Another window in front: everything goes quiet (and the sound engine
     rests); back in front, it carries on where it was. */
  away(on){
    if (AC){ try { on ? AC.suspend() : AC.resume(); } catch (e) {} }
    /* (back in front mid-freeze: the music stays stopped) */
    songs.setVolume(on || held ? 0 : state.vol, state.muted);
    songPlayer.setVolume(on || held ? 0 : state.vol, state.muted);
  }
};

/* Quietly: whatever runs inside makes no sound - for the home screen's
   trailers, real games playing themselves in the banner. Every sound and
   every word goes through here, so wrapping them all is enough. */
let hushDepth = 0;
export const isQuiet = () => hushDepth > 0;
export function quietly(fn){ hushDepth++; try { return fn(); } finally { hushDepth--; } }
for (const obj of [sfx, music]){
  for (const k of Object.keys(obj)){
    const d = Object.getOwnPropertyDescriptor(obj, k);
    if (!d || typeof d.value !== 'function') continue;
    const f = d.value;
    obj[k] = function(...a){ return hushDepth ? undefined : f.apply(obj, a); };
  }
}
