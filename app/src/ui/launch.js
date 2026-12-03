/* Going into a game: picking a tile goes straight to the launch sequence (the owner's approved mock-up, docs/home/mock/, 2026-12-02), which replaces the
   old loading screen. A dark ground; the two Orlis cubes (blue, violet) hop in together and land as the Orlis logo, with a glow, a ring and sparks, on the
   ONE bright strike of the Orlis launch sting (audio/cues/orlis-launch-sting.ogg: the strike is 0.06 s into the file and it rings about three seconds);
   then the game's name card (cover, name, one line) comes in under the breathing logo and stays for as long as the game and the camera need, however long.
   The game's own page is made underneath; when it is ready it fades the whole thing away (release) and the game is there. Never a blank screen.

     launch.begin({ url, name, blurb })   the sequence, at once (url: the game's cover, for its card). The sting plays once, here - not on coming back to Home.
     launch.card({ title, blurb })        make sure the card is there (it is, from begin, when the game is named)
     launch.release()                     cross-fade into the game
     launch.at                            when it began (ms)
     launch.landed()                      a promise: the logo has landed, the card is fully in and painted (two frames after it was drawn). main.js starts the camera only after it (0089).
     launch.minMs                         the least wall time the sequence takes with no stutter (for the stills' tools)
     launch.seek(T)                       (stills and tests) stop the clock and draw the sequence at T seconds after the landing

   The clock (decision 0089): the sequence is drawn from its own clock, which advances by each frame's time with the step capped (CAP, 1/30 s), so a stall of the main thread
   (the body tracker starting on a modest PC) PAUSES the animation instead of skipping it: the landing frame is always drawn. The sting is started from that clock at the strike
   and is never cancelled. Once the card is painted the JS stops: the card is the one screen that may freeze, and it keeps moving by compositor-only CSS (class `still`).
   The power-on intro (ui/boot.js) is this same sequence (Signature, drawSignature) without the card.

   The timing (TIMES): the cubes appear about a second and a half before the landing; the landing is the sting's strike, so the sting is started a hair early (the audio element's own
   start-up) by the clock. With reduced motion: no hops, no ring, no sparks, no breathing - the logo simply fades in (the sting still plays). */
import { launchScene } from './brand.js';
import { songPlayer } from '../audio/songs.js';
import { STING_STRIKE } from '../audio/cues.js';

export const STING = 'orlis-launch-sting';
/* seconds: from the pick to the landing, the cubes' three hops before it, and how long after the landing the game is held at least (the card is in by then) */
export const TIMES = { lead: 1.9, hopFrom: -1.5, holdAfter: 1.2, leadReduced: 0.45 };
/* the most one frame may advance the sequence clock (seconds): a longer frame (a stall) shows as one ordinary step, so nothing is skipped */
export const CAP = 1 / 30;
const AUDIO_EARLY = 0.05;       /* (an audio element takes a moment to begin: the sting starts this much before the landing so the strike and the landing meet) */

const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const unit = (el) => { try { return parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 10.8; } catch { return 10.8; } };

/* the cubes' three hops (two small, one big that lands on the strike): [start, end, from-fraction, to-fraction, height], seconds relative to the landing */
const HOPS = [[-1.5, -1.05, 1, 0.62, 48], [-1.05, -0.62, 0.62, 0.28, 42], [-0.62, 0, 0.28, 0, 70]];
const BLUE = [-260, 80, 32, 96, -25], VIOLET = [260, -40, 66, 34, 40];      /* where each cube starts (x, y offsets in the logo's own units), its centre, its starting tilt */

/* ---------- the picture, at T seconds after the landing (negative: before it); shared by the launch and the power-on intro ---------- */
export function drawSignature(sc, T, reduced = false){
  if (!sc) return;
  const u = unit(sc.el);
  const { glow, ring, logoWrap, lg, cubeB, cubeV, word, sparks, card } = sc;
  if (!cubeB || !cubeV || !word) return;       /* (a page with no real markup: the tests' little DOM) */
  if (reduced){
    /* no hops, ring, sparks or breathing: the logo, in place, fades in; the card comes after */
    for (const g of [cubeB, cubeV]){ g.setAttribute('transform', ''); g.style.opacity = 1; }
    const k = ease((T + TIMES.leadReduced) / 0.4);
    logoWrap.style.opacity = k; word.style.opacity = 1; word.style.width = ''; word.style.clipPath = ''; lg.style.gap = '.28em';
    glow.style.opacity = 0.5 * k; glow.style.transform = 'scale(1)'; ring.style.opacity = 0; for (const d of sparks) d.style.opacity = 0;
    const ck = ease((T - 0.3) / 0.4); card.style.opacity = ck; card.style.transform = '';
    return;
  }
  /* the cubes: three hops from far apart to the logo; the big one lands on the strike */
  const place = (g, base, delay) => {
    let frac = 1, ht = 0, rot = base[4];
    for (const [a0, a1, f0, f1, H] of HOPS){
      const a = a0 + delay, b = a1 + delay;
      if (T >= a && T <= b){ const x = (T - a) / (b - a); frac = lerp(f0, f1, ease(x)); ht = Math.sin(Math.PI * x) * H; rot = lerp(base[4] * f0, base[4] * f1, ease(x)); break; }
      if (T > b){ frac = f1; rot = base[4] * f1; }
    }
    if (T > 0.01 + delay){ frac = 0; rot = 0; }
    const land = T >= -0.02 + delay ? Math.exp(-(T - delay) * 9) * Math.sin((T - delay) * 40) : 0;     /* the little wobble after landing */
    const dx = base[0] * frac, dy = base[1] * frac - ht;
    g.setAttribute('transform', `translate(${dx} ${dy}) rotate(${rot} ${base[2]} ${base[3]}) translate(${base[2]} ${base[3]}) scale(${1 + 0.1 * land} ${1 - 0.1 * land}) translate(${-base[2]} ${-base[3]})`);
    g.style.opacity = ease((T - HOPS[0][0] + 0.1) / 0.2);
  };
  place(cubeB, BLUE, 0);
  place(cubeV, VIOLET, 0.05);
  /* the glow and the ring on the strike; then the glow breathes */
  const burst = T >= 0 ? Math.exp(-T * 2.2) : 0, breathe = 0.5 + 0.5 * Math.sin((T - 0.4) / 3.4 * Math.PI * 2);
  glow.style.opacity = T < -0.62 ? 0 : (T < 0 ? ease((T + 0.62) / 0.62) * 0.35 : clamp(0.38 + 0.55 * burst + 0.12 * breathe * ease(T / 1.2)));
  glow.style.transform = `scale(${T < 0 ? 0.7 + 0.2 * ease((T + 0.62) / 0.62) : 0.9 + 0.35 * burst + 0.05 * breathe})`;
  const rk = clamp(T / 0.9);
  ring.style.opacity = T >= 0 ? (1 - rk) * 0.85 : 0; ring.style.transform = `scale(${0.5 + 3.4 * ease(rk)})`; ring.style.borderWidth = `${(1 - rk) * 0.9 * u + 1}px`;
  sparks.forEach((d, i) => {
    const a = (i / sparks.length) * Math.PI * 2 + 0.3, sk = clamp((T - 0.01) / 1.1);
    d.style.opacity = T >= 0 ? (1 - sk) : 0;
    const r = (7 + (i % 3) * 3) * u * ease(sk) * 1.8;
    d.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r - 2 * u * sk}px) rotate(${i * 40 + sk * 140}deg) scale(${1 - 0.5 * sk})`;
  });
  /* the wordmark pops in with the strike; the logo breathes gently after */
  const wk = ease(T / 0.5);
  if (word._w == null){ word.style.width = ''; word._w = word.offsetWidth || 0; }
  if (word._w) word.style.width = `${wk * word._w}px`;
  word.style.clipPath = `inset(-30% ${(1 - wk) * 100}% -30% -5%)`;
  lg.style.gap = `${0.28 * wk}em`;
  word.style.opacity = Math.min(1, wk * 1.6); word.style.transform = `scale(${0.94 + 0.06 * wk})`;
  const sw = Math.sin((T - 0.5) / 3.4 * Math.PI * 2), br = T > 0.5 ? 1 + 0.022 * sw : 1;
  logoWrap.style.transform = `scale(${br}) translateY(${-0.5 * u * (T > 0.5 ? sw : 0)}px)`;
  logoWrap.style.opacity = 1;
  /* the game's name card, a moment after the landing */
  const ck = ease((T - 0.6) / 0.5);
  card.style.opacity = ck; card.style.transform = `translateY(${(1 - ck) * 2.4 * u}px)`;
}

/* The sequence's clock and sting (decision 0089), used by launch.begin and by the power-on intro. advance(dt) moves the clock by the frame's time, capped (CAP), draws, and
   starts the sting once when the clock reaches the strike (a hair early for the audio element's start-up). Nothing cancels the sting. */
export class Signature {
  constructor(scene, { reduced = reducedMotion() } = {}){
    this.scene = scene; this.reduced = reduced;
    this.lead = reduced ? TIMES.leadReduced : TIMES.lead;
    this.T = -this.lead; this.stung = false; this.muted = false; this.after = 0;
    try { songPlayer.prepareShot(STING); } catch (e) {}
    this.draw();
  }
  get elapsed(){ return this.T + this.lead; }
  draw(){ drawSignature(this.scene, this.T, this.reduced); }
  /* (limit: the clock does not go past it. globalThis.__sigGate, if a number, is a limit too: the stills' tool stops the sequence exactly where it wants a picture) */
  advance(dt, limit = Infinity){
    const gate = globalThis.__sigGate;
    this.T = Math.max(this.T, Math.min(limit, typeof gate === 'number' ? gate : Infinity, this.T + Math.min(Math.max(0, dt), CAP))); this.step();
  }
  /* (a skip: jump the clock; a sting not yet started is not started late) */
  jump(T){ if (!this.stung) this.muted = true; this.T = Math.max(this.T, T); this.step(); }
  step(){
    if (!this.stung && !this.muted && this.T >= -(STING_STRIKE + AUDIO_EARLY)){ this.stung = true; try { songPlayer.shot(STING); } catch (e) {} }
    this.draw();
    if (this.T >= TIMES.holdAfter) this.after++;
  }
  /* the landing is done and the card is in, and two frames have gone by since it was drawn (so it is painted) */
  get painted(){ return this.after >= 3; }
}

export const launch = {
  el: null, at: 0, url: null, scene: null, sig: null, lead: TIMES.lead, run: null, reduced: false, ready: null, fallback: null,

  get played(){ return !!(this.sig && this.sig.stung); },
  get minMs(){ return (this.lead + TIMES.holdAfter) * 1000; },

  begin({ url = null, name = '', blurb = '' } = {}){
    this.release(true);
    const el = document.createElement('div');
    el.className = 'launchveil';
    this.url = url;
    this.scene = launchScene();
    el.appendChild(this.scene.el);
    document.body.appendChild(el);
    this.el = el; this.at = performance.now();
    this.reduced = reducedMotion();
    this.sig = new Signature(this.scene, { reduced: this.reduced });
    this.lead = this.sig.lead;
    let done; const ready = new Promise((r) => { done = r; });
    const run = this.run = { on: true, done };
    this.ready = ready;
    if (name) this.card({ title: name, blurb });
    this.frame(-this.lead);
    /* the clock: the picture follows it, frame by frame (a stall pauses it); once the card is painted the JS stops and the CSS carries on */
    const finish = () => { run.on = false; el.classList.add('still'); run.done(true); };
    if (typeof requestAnimationFrame === 'function'){
      let last = performance.now();
      const step = (now) => {
        if (!run.on) return;
        const t = typeof now === 'number' ? now : performance.now();
        const dt = Math.max(0, (t - last) / 1000); last = t;
        this.sig.advance(dt);
        if (this.sig.painted) finish(); else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else {
      /* (a page with no animation frames at all - the tests' little DOM - ticks the same clock from a timer) */
      this.fallback = setInterval(() => { if (!run.on) return; this.sig.advance(1 / 60); if (this.sig.painted){ clearInterval(this.fallback); this.fallback = null; finish(); } }, 1000 / 60);
    }
  },

  /* resolves once the logo has landed and the card is fully in and painted; at once when there is no launch cover */
  landed(){ return this.el && this.ready ? this.ready : Promise.resolve(true); },

  card({ title = '', blurb = '' } = {}){
    const el = this.el; if (!el || !this.scene || this.scene.card.querySelector('.loadcard')) return;
    el.classList.add('hascard');
    const card = document.createElement('div'); card.className = 'loadcard';
    const pic = document.createElement('div'); pic.className = 'lcv'; if (this.url) pic.style.backgroundImage = `url(${this.url})`;
    const words = document.createElement('div'); words.className = 'lwords';
    const b = document.createElement('b'); b.textContent = title; words.appendChild(b);
    if (blurb){ const s = document.createElement('span'); s.textContent = blurb; words.appendChild(s); }
    card.append(pic, words); this.scene.card.appendChild(card);
  },

  release(now = false){
    const el = this.el; if (!el) return;
    this.el = null;
    if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
    const run = this.run; this.run = null;
    if (now){ if (run) run.on = false; el.remove(); return; }
    el.classList.add('away');
    setTimeout(() => { if (run) run.on = false; el.remove(); }, 800);
  },


  /* for stills and tests: stop the clock and draw the sequence at T seconds after the landing */
  seek(T){ if (this.run) this.run.on = false; this.frame(T); },
  frame(T){ drawSignature(this.scene, T, this.reduced); }
};
