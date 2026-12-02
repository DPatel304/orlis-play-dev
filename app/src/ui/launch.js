/* Going into a game: picking a tile goes straight to the launch sequence (the owner's approved mock-up, docs/home/mock/, 2026-12-02), which replaces the
   old loading screen. A dark ground; the two Orlis cubes (blue, violet) hop in together and land as the Orlis logo, with a glow, a ring and sparks, on the
   ONE bright strike of the Orlis launch sting (audio/cues/orlis-launch-sting.ogg: the strike is 0.06 s into the file and it rings about three seconds);
   then the game's name card (cover, name, one line) comes in under the breathing logo and stays for as long as the game and the camera need, however long.
   The game's own page is made underneath; when it is ready it fades the whole thing away (release) and the game is there. Never a blank screen.

     launch.begin({ url, name, blurb })   the sequence, at once (url: the game's cover, for its card). The sting plays once, here - not on coming back to Home.
     launch.card({ title, blurb })        make sure the card is there (it is, from begin, when the game is named)
     launch.release()                     cross-fade into the game
     launch.at                            when it began (ms)
     launch.minMs                         how long (from `at`) the game must be kept waiting so the landing and the sting always finish: main.js holds the game for it
     launch.seek(T)                       (stills and tests) stop the clock and draw the sequence at T seconds after the landing

   The timing (TIMES): the cubes appear about a second and a half before the landing; the landing is the sting's strike, so the sting is started a hair early (the audio element's own
   start-up) and the landing is drawn by the clock. With reduced motion: no hops, no ring, no sparks, no breathing - the logo simply fades in (the sting still plays). */
import { launchScene } from './brand.js';
import { songPlayer } from '../audio/songs.js';
import { STING_STRIKE } from '../audio/cues.js';

export const STING = 'orlis-launch-sting';
/* seconds: from the pick to the landing, the cubes' three hops before it, and how long after the landing the game is held at least (the card is in by then) */
export const TIMES = { lead: 1.9, hopFrom: -1.5, holdAfter: 1.2, leadReduced: 0.45 };
const AUDIO_EARLY = 0.05;       /* (an audio element takes a moment to begin: the sting starts this much before the landing so the strike and the landing meet) */

const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const unit = (el) => { try { return parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 10.8; } catch { return 10.8; } };

/* the cubes' three hops (two small, one big that lands on the strike): [start, end, from-fraction, to-fraction, height], seconds relative to the landing */
const HOPS = [[-1.5, -1.05, 1, 0.62, 48], [-1.05, -0.62, 0.62, 0.28, 42], [-0.62, 0, 0.28, 0, 70]];
const BLUE = [-260, 80, 32, 96, -25], VIOLET = [260, -40, 66, 34, 40];      /* where each cube starts (x, y offsets in the logo's own units), its centre, its starting tilt */

export const launch = {
  el: null, at: 0, url: null, scene: null, lead: TIMES.lead, run: null, timer: null, played: false, reduced: false,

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
    this.reduced = reducedMotion(); this.lead = this.reduced ? TIMES.leadReduced : TIMES.lead; this.played = false;
    if (name) this.card({ title: name, blurb });
    this.frame(-this.lead);
    /* the sting: opened already (Home does that), played once, here */
    try { songPlayer.prepareShot(STING); } catch (e) {}
    this.timer = setTimeout(() => { this.timer = null; this.played = true; try { songPlayer.shot(STING); } catch (e) {} }, Math.max(0, (this.lead - STING_STRIKE - AUDIO_EARLY) * 1000));
    /* the clock: the picture follows it */
    const run = this.run = { on: true };
    if (typeof requestAnimationFrame === 'function'){
      const step = () => { if (!run.on) return; this.frame((performance.now() - this.at) / 1000 - this.lead); requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  },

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
    if (this.timer){ clearTimeout(this.timer); this.timer = null; }
    const run = this.run; this.run = null;
    if (now){ if (run) run.on = false; el.remove(); return; }
    el.classList.add('away');
    setTimeout(() => { if (run) run.on = false; el.remove(); }, 800);
  },

  /* for stills and tests: stop the clock and draw the sequence at T seconds after the landing */
  seek(T){ if (this.run) this.run.on = false; this.frame(T); },

  /* ---------- the picture, at T seconds after the landing (negative: before it) ---------- */
  frame(T){
    const sc = this.scene; if (!sc) return;
    const u = unit(sc.el);
    const reduced = this.reduced;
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
};
