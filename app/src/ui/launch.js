/* Going into a game, and coming back out (decision 0117, which replaces 0095's tile zoom, cover and shrink; owner, 2026-12-07: "more generic and standard").

   The way in, for every game (built-in, LABS, sandboxed, downloaded, made in Create) and from every screen (Home, Create, a store preview, the results stage on Play again, the line-up, the
   phones' join card): whatever is on screen fades (the standard page crossfade, ui/transition.js PAGE_S) to ONE plain branded screen, the Orlis backdrop (ui/backdrop.js: a soft Orlis wash
   and the logo). The Orlis launch sting strikes as it lands. It is the loading screen: it stays, unmoving, until the camera is ready. Then the shell paints the same picture on the game's
   canvas, and How to play and Ready... Set... GO! happen on it (games/round-start.js); after GO it fades into the game. No game is previewed (no cover, no blurred world), so nothing "flips".
   The way out (Home, Back to Create): the game fades to the same backdrop, it holds a moment, and it fades to the next screen. The Orlis signature (the cubes' hops) is for power-on only (ui/boot.js).

     launch.begin({ under, sting, hold })  the fade in, at once. under: a snapshot to fade from when the screen is about to be cleared; sting: play the launch sting (not on Play again)
     launch.landed()      a promise: the backdrop is in AND painted (two animation frames after). main.js starts the camera only after it (0089).
     launch.held()        a promise: it has been held its least time after landing
     launch.takeCover()   the picture for the shell to paint (always one, launch or not)
     launch.drop()        the shell has painted it: the page's copy goes (once its own fade is over)
     launch.release(now)  the backdrop goes (the standard fade, or at once): for a screen that is not a round's start (the line-up, the phones' join card)
     launch.snapshot()    the screen as it is now (to fade from)
     launch.leave({ snap })   the way out: snap fades to the backdrop, it holds, it fades to the screen built beneath it
     launch.seek(T)       (stills and tests) stop the clock and put the fade at T seconds after its landing (negative: before it)

   Only opacity moves, by the browser's own animation engine (the Web Animations API), so a blocked main thread cannot stop it. The clock (0089, kept): the sting is started from the launch's
   own clock, which advances by each frame's time with the step capped (CAP, 1/30 s), so a stall pauses it instead of skipping it, and nothing cancels the sting. These are fades already, so
   Calmer motion (ui/motion.js) changes nothing here.

   The power-on intro (ui/boot.js) is the Signature (below): its picture and clock, in the same file as it always was (decision 0089's signature, on white by 0094). */
import { songPlayer } from '../audio/songs.js';
import { STING_STRIKE } from '../audio/cues.js';
import { calmerMotion } from './motion.js';
import { orlisBackdrop } from './backdrop.js';
import { PAGE_S, PAGE_MS } from './transition.js';

export const STING = 'orlis-launch-sting';
/* the power-on signature's seconds: from its start to the landing, the cubes' three hops before it (holdAfter only counts frames for Signature.painted) */
export const TIMES = { lead: 1.9, hopFrom: -1.5, holdAfter: 1.2, leadReduced: 0.45 };
/* the most one frame may advance the sequence clock (seconds): a longer frame (a stall) shows as one ordinary step, so nothing is skipped */
export const CAP = 1 / 30;
const AUDIO_EARLY = 0.05;       /* (an audio element takes a moment to begin: the sting starts this much before the landing so the strike and the landing meet) */

const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
export const reducedMotion = () => calmerMotion();      /* (0095: the operating system's setting is not asked; Orlis's own "Calmer motion" is) */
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



/* ======================= the way into a game and back out: one fade through the Orlis backdrop (decision 0117) ======================= */
/* seconds: every fade to and from the backdrop is the standard page crossfade (ui/transition.js PAGE_S); the least the backdrop is held after a launch's fade (so it reads as a beat,
   however quick the camera), and after Play again's; and how long it is held on the way out before the next screen fades in */
export const FADE = { secs: PAGE_S, hold: 0.8, holdAgain: 0.25, holdOut: 0.15 };

/* the people icon (icons.js 'people', drawn as a small line icon in the ink) */
const PEOPLE = '<svg class="zc-people" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.6" fill="currentColor"/><path d="M2.5 20c0-3.9 2.9-6.4 6.5-6.4s6.5 2.5 6.5 6.4z" fill="currentColor"/><circle cx="16.8" cy="8.6" r="2.9" fill="currentColor" opacity=".65"/><path d="M15.6 13.9c3.4-.4 6 1.8 6 5.6h-4.4c0-2.2-.6-4.1-1.6-5.6z" fill="currentColor" opacity=".65"/></svg>';
const div = (cls, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const canAnimate = (e) => !!e && typeof e.animate === 'function';
const screenSize = () => ({ W: Math.max(1, innerWidth || 1920), H: Math.max(1, innerHeight || 1080) });
/* the backdrop is made for this screen's own shape (1920 wide), so nothing is cut or stretched */
const pictureSize = (W, H) => ({ w: 1920, h: Math.max(800, Math.min(1600, Math.round(1920 * H / W))) });

/* The launch's own clock and sting (decision 0089's rule, kept): it advances by each frame's time with the step capped (CAP), so a stall pauses it instead of skipping it; the sting is
   started once, when the clock reaches the strike (a hair early for the audio element's start-up), and nothing cancels it. T is seconds after the backdrop is fully in (negative before). */
export class ZoomClock {
  constructor(lead = FADE.secs, { sting = true } = {}){
    this.lead = lead; this.T = -lead; this.stung = false; this.muted = !sting; this.after = 0;
    if (sting){ try { songPlayer.prepareShot(STING); } catch (e) { /* (no sound is no reason to stop) */ } }
    this.step();
  }
  get elapsed(){ return this.T + this.lead; }
  advance(dt){
    const gate = globalThis.__sigGate;           /* (the stills' tool stops the clock exactly where it wants a picture) */
    this.T = Math.max(this.T, Math.min(typeof gate === 'number' ? gate : Infinity, this.T + Math.min(Math.max(0, dt), CAP))); this.step();
  }
  step(){
    if (!this.stung && !this.muted && this.T >= -(STING_STRIKE + AUDIO_EARLY)){ this.stung = true; try { songPlayer.shot(STING); } catch (e) { /* (silent) */ } }
    if (this.T >= 0) this.after++;
  }
  /* the backdrop is fully in */
  get landed(){ return this.T >= 0; }
  /* it is in and two frames have gone by since (so it is painted) */
  get painted(){ return this.after >= 3; }
}
const drop = (e) => { try { if (e && typeof e.remove === 'function') e.remove(); } catch { /* (gone already) */ } };

export const launch = {
  el: null, at: 0, clock: null, run: null, ready: null, heldP: null, fallback: null, back: null, pic: null, anims: [], lead: FADE.secs, art: null, pending: null,

  /* the sting has played for this launch */
  get played(){ return !!(this.clock && this.clock.stung); },
  /* the least wall time of a launch with no stutter: the fade and the hold after it (for the stills' tools) */
  get minMs(){ return (this.lead + FADE.hold) * 1000; },

  /* The way in, for every game and from every screen: the Orlis backdrop fades in over whatever is on screen (PAGE_S). under: a snapshot of the screen to fade from (launch.snapshot()), for a
     screen that is about to be cleared (the results stage on Play again, the line-up, the phones' join card); from Home nothing is needed, Home stays where it is under the fade.
     sting: the Orlis launch sting strikes as the backdrop lands (a pick from Home, from Create, from a store preview; not Play again). hold: the least time it stays after landing.
     (g, from and url are accepted and ignored: no game is previewed any more, 0117.) info: { name, players, label } (home-model.js launchInfo): the game's name and how many play, in
     words over the backdrop's middle while it loads (the owner, 2026-12-15: the players are off the tiles; no picture of the game, so 0117's "nothing flips" holds). */
  begin({ under = null, sting = true, hold = FADE.hold, info = null } = {}){
    this.release(true); this.dropBack();
    const { W, H } = screenSize();
    const size = pictureSize(W, H);
    const root = div('zoomveil'), pic = this.pic = div('zc-pic');
    const art = this.art = orlisBackdrop(size);
    if (art){ const cv = div('zc-art', 'canvas'); cv.width = art.width; cv.height = art.height; try { cv.getContext('2d').drawImage(art, 0, 0); } catch { /* (no canvas in the tests' little DOM) */ } pic.appendChild(cv); }
    else pic.classList.add('zc-plain');
    if (info && info.name){
      const card = div('zc-info'), nm = div('', 'b'); nm.textContent = info.name; card.appendChild(nm);
      if (info.players){ const who = div('zc-who', 'span'); who.innerHTML = PEOPLE; who.append(info.players); if (info.label) who.setAttribute('aria-label', info.label); card.appendChild(who); }
      pic.appendChild(card);
    }
    if (under){ under.classList.add('zc-under'); root.appendChild(under); }
    root.appendChild(pic);
    document.body.appendChild(root);
    this.el = root; this.at = performance.now();
    const lead = this.lead = FADE.secs, ms = lead * 1000;
    const anims = this.anims = [];
    if (canAnimate(pic)){ try { anims.push(pic.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out', fill: 'both' })); } catch { /* (no animation: it is simply there) */ } }
    /* the clock: the sting is started from it, and "painted" is two frames after the fade ends. Then the JS stops: the backdrop does not move, so it may freeze while the camera starts. */
    this.clock = new ZoomClock(lead, { sting });
    let done; const ready = new Promise((r) => { done = r; });
    const run = this.run = { on: true, done };
    this.ready = ready;
    let heldDone; this.heldP = new Promise((r) => { heldDone = r; });
    const finish = () => {
      run.on = false; if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
      if (under) drop(under);                                   /* (what it faded from is covered now) */
      const left = Math.max(0, hold - this.clock.T);
      setTimeout(() => heldDone(true), left * 1000);
      run.done(true);
    };
    if (typeof requestAnimationFrame === 'function'){
      let last = performance.now();
      const step = (now) => {
        if (!run.on) return;
        const t = typeof now === 'number' ? now : performance.now();
        const dt = Math.max(0, (t - last) / 1000); last = t;
        this.clock.advance(dt);
        if (this.clock.painted) finish(); else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else {
      /* (a page with no animation frames at all - the tests' little DOM - ticks the same clock from a timer) */
      this.fallback = setInterval(() => { if (!run.on) return; this.clock.advance(1 / 60); if (this.clock.painted) finish(); }, 1000 / 60);
    }
  },

  /* resolves once the backdrop is in and painted; at once when there is none */
  landed(){ return this.el && this.ready ? this.ready : Promise.resolve(true); },
  /* resolves once the backdrop has been there for its least time after landing; at once when there is none */
  held(){ return this.el && this.heldP ? this.heldP : Promise.resolve(true); },

  /* The shell takes the picture over (the background of How to play and Ready... Set... GO!, drawn on the game's canvas): the backdrop itself (no blur, no title: it is already plain). Always
     a picture, launch or not, so every round starts on the same screen. The page's copy stays up until the shell has painted it AND its own fade is over (drop()). */
  takeCover(){
    const { W, H } = screenSize();
    const art = this.el && this.art ? this.art : orlisBackdrop(pictureSize(W, H));
    if (!art) return null;
    return { art, cover: null, soft: null, w: art.width, h: art.height, scale: 1, rate: 0, backdrop: true };
  },
  /* the shell has painted the backdrop: the page's copy goes (at once if it is fully in, else as soon as its fade is over: nothing is cut short) */
  drop(){
    if (!this.el) return;
    if (this.clock && this.clock.landed){ this.release(true); return; }
    if (this.pending) return;
    const el = this.el;
    this.pending = this.landed().then(() => { this.pending = null; if (this.el === el) this.release(true); });
  },

  /* the backdrop goes: the standard fade (a screen that is not a round's start comes up: the line-up, the phones' join card), or at once */
  release(now = false){
    const el = this.el; if (!el) return;
    this.el = null; this.pic = null; this.pending = null;
    if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
    const run = this.run; this.run = null;
    if (now){ if (run) run.on = false; for (const a of this.anims) { try { a.cancel(); } catch { /* (gone) */ } } this.anims = []; drop(el); return; }
    el.classList.add('away');
    setTimeout(() => { if (run) run.on = false; drop(el); }, PAGE_MS + 80);
  },

  /* ---- the way back ---- */
  /* the screen as it is now (the results stage, a paused game, a page about to be cleared): the game's canvas, copied, and the page's own things, cloned */
  snapshot(){
    try {
      const wrap = div('zc-snap');
      const stage = document.getElementById('stage');
      if (stage && stage.width && stage.getContext){
        const cv = div('zc-art', 'canvas'); cv.width = stage.width; cv.height = stage.height;
        const c = cv.getContext('2d'); if (c) c.drawImage(stage, 0, 0);
        wrap.appendChild(cv);
      }
      const ui = document.getElementById('ui');
      if (ui && ui.cloneNode){ const cl = ui.cloneNode(true); cl.removeAttribute('id'); cl.className = 'uiclone'; cl.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); wrap.appendChild(cl); }
      return wrap;
    } catch { return null; }
  },

  /* The way out of a game (Home, Back to Create; from the results stage, the pause card, "Still there?"): the snapshot of the game fades to the Orlis backdrop (PAGE_S), the backdrop holds a
     moment, then fades away to the next screen, which was built beneath it (PAGE_S). The same for every game; no zoom, no shrink, no sound. Resolves when it is over. */
  leave({ snap = null } = {}){
    this.release(true); this.dropBack();
    const { W, H } = screenSize();
    const root = this.back = div('zoomveil back'), pic = div('zc-pic');
    root.style.pointerEvents = 'none';
    const art = orlisBackdrop(pictureSize(W, H));
    if (art){ const cv = div('zc-art', 'canvas'); cv.width = art.width; cv.height = art.height; try { cv.getContext('2d').drawImage(art, 0, 0); } catch { /* (tests) */ } pic.appendChild(cv); }
    else pic.classList.add('zc-plain');
    if (snap){ snap.classList.add('zc-under'); root.appendChild(snap); }
    root.appendChild(pic);
    document.body.appendChild(root);
    const ms = PAGE_MS, hold = FADE.holdOut * 1000, total = ms * 2 + hold;
    const anims = this.anims = [];
    const add = (e, kf, o) => { if (!canAnimate(e)) return null; try { const a = e.animate(kf, { fill: 'both', ...o }); anims.push(a); return a; } catch { return null; } };
    add(pic, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
    if (snap) add(snap, [{ opacity: 1 }, { opacity: 1, offset: ms / total }, { opacity: 0, offset: Math.min(1, (ms + 1) / total) }, { opacity: 0 }], { duration: total, easing: 'linear' });
    add(root, [{ opacity: 1 }, { opacity: 1, offset: (ms + hold) / total }, { opacity: 0 }], { duration: total, easing: 'ease-out' });
    return new Promise((resolve) => {
      let over = false;
      const end = () => { if (over) return; over = true; if (this.back === root) this.back = null; drop(root); this.anims = []; resolve(true); };
      setTimeout(end, total + 60);
    });
  },
  dropBack(){ const b = this.back; this.back = null; if (b){ for (const a of this.anims) { try { a.cancel(); } catch { /* (gone) */ } } this.anims = []; drop(b); } },

  /* for stills and tests: stop the clock and put the fade at T seconds after its landing (negative: before it) */
  seek(T){
    if (this.run) this.run.on = false;
    if (this.clock) this.clock.T = T;
    const ms = Math.max(0, (T + this.lead) * 1000);
    for (const a of this.anims){ try { a.pause(); a.currentTime = ms; } catch { /* (no animation to set) */ } }
  }
};
