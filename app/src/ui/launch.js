/* Going into a game, and coming back out (decisions 0228 and 0230; the owner, 2026-12-23: "This transition looks great! Build it").

   The way in, for every game (built-in, LABS, sandboxed, downloaded, made in Create) and from every screen: the tile that was picked grows into a big window on Home's own land, with the game's
   name over it and Cubo beside it (ui/game-window.js draws it). The Orlis launch sting strikes as it lands. It stays, unmoving, until the camera is ready; then the shell paints the same
   picture on the game's canvas and carries on from there: the game plays itself in the window, and the window grows into the game.
   Play again and the way out (Home, Back to Create): the screen as it was fades straight into the next one, built beneath it. The Orlis signature (the cubes' hops) is for power-on only (ui/boot.js).

     launch.begin({ g, from, cubo, under, sting })  at once. g: the game. from: the picked tile's element (none: the window just comes up). cubo: { el, t }, Home's own Cubo and his clock: he stays
                          where he is (none: he comes up in that same place). under: a snapshot to come from when the screen is about
                          to be cleared; sting: play the launch sting
     launch.landed()      a promise: the window is in AND painted (two animation frames after). main.js starts the camera only after it (0089).
     launch.takeCover()   what the shell needs to draw the same picture (null when no launch is up)
     launch.release(now)  what is up goes, at once (the shell has painted it) or with the standard fade (a screen that is not a round's start: the line-up, the phones' join card)
     launch.snapshot()    the screen as it is now (to come from)
     launch.cover(snap), launch.reveal()   hold that snapshot over everything while the next screen is built, then fade it away
     launch.seek(T)       (stills and tests) stop the clock and put the window at T seconds after its landing (negative: before it)

   The clock (0089, kept): the sting and the tile's growth run on the launch's own clock, which advances by each frame's time with the step capped (CAP, 1/30 s), so a stall pauses them instead
   of skipping them, and nothing cancels the sting. The way back is a fade by the browser's own animation engine.

   The power-on intro (ui/boot.js) is the Signature (below): its picture and clock, in the same file as it always was (decision 0089's signature, on white by 0094). */
import { songPlayer } from '../audio/songs.js';
import { STING_STRIKE } from '../audio/cues.js';
import { calmerMotion } from '../toolbox/motion.js';
import { PAGE_MS } from '../toolbox/transition.js';
import { lerp } from '../math.js';
import { drawWindow, loadPictures, cuboSpot } from './game-window.js';
import { account } from './account.js';
import { dressOf } from './gifts.js';

export const STING = 'orlis-launch-sting';
/* the power-on signature's seconds: from its start to the landing, the cubes' three hops before it (holdAfter only counts frames for Signature.painted) */
export const TIMES = { lead: 1.9, hopFrom: -1.5, holdAfter: 1.2, leadReduced: 0.45 };
/* the most one frame may advance the sequence clock (seconds): a longer frame (a stall) shows as one ordinary step, so nothing is skipped */
export const CAP = 1 / 30;
const AUDIO_EARLY = 0.05;       /* (an audio element takes a moment to begin: the sting starts this much before the landing so the strike and the landing meet) */

const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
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



/* ======================= the way into a game and back out (decisions 0117, 0228) ======================= */
/* seconds: the tile grows into the window (0230); the fades are the standard page crossfade (toolbox/transition.js) */
export const FADE = { secs: 0.75 };

const div = (cls, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const screenSize = () => ({ W: Math.max(1, innerWidth || 1920), H: Math.max(1, innerHeight || 1080) });

/* The launch's own clock and sting (decision 0089's rule, kept): it advances by each frame's time with the step capped (CAP), so a stall pauses it instead of skipping it; the sting is
   started once, when the clock reaches the strike (a hair early for the audio element's start-up), and nothing cancels it. T is seconds after the window has landed (negative before). */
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
  /* the window is in its place */
  get landed(){ return this.T >= 0; }
  /* it is in and two frames have gone by since (so it is painted) */
  get painted(){ return this.after >= 3; }
}
const drop = (e) => { try { if (e && typeof e.remove === 'function') e.remove(); } catch { /* (gone already) */ } };

export const launch = {
  el: null, clock: null, run: null, ready: null, fallback: null, back: null, lifted: [], lead: FADE.secs, art: null, draw: null,

  /* The way in, for every game and from every screen (0230): the tile that was picked (from: its element, or none) grows into the window on Home's own land, over whatever is on screen.
     g: the game. under: a snapshot of the screen to come from (launch.snapshot()), for a screen that is about to be cleared (the line-up, the phones' join card).
     sting: the Orlis launch sting strikes as the window lands (a pick from Home, from Create, from a store preview). */
  begin({ g = null, under = null, sting = true, from = null, cubo = null } = {}){
    this.release(true);
    const { W, H } = screenSize(), dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const root = div('zoomveil'), cv = div('zc-art', 'canvas');
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const b = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null, rect = b && b.width ? { x: b.left, y: b.top, w: b.width, h: b.height, r: b.width * 0.1 } : null;
    const cb = cubo && cubo.el.getBoundingClientRect(), at = cb && cb.width ? cuboSpot(cb.width, cb.height) : null, spot = at && { x: cb.left + at.x, base: cb.top + at.base, h: at.h }, t0 = at ? cubo.t : 0;
    /* (the tile, and Cubo, lift off the page as they are drawn here: never two of either) */
    const lift = (el) => { if (!this.lifted.includes(el)){ el.style.visibility = 'hidden'; this.lifted.push(el); } };
    let c = null; try { c = cv.getContext('2d'); } catch { /* (no canvas in the tests' little DOM) */ }
    const pics = loadPictures(g, rect, () => draw());
    const art = this.art = { name: g ? g.name : '', calm: calmerMotion(), lineA: 0, t: 0, cubo: spot, dress: dressOf(account.signedIn && account.current && account.current.id), get land(){ return pics.land; }, get cover(){ return pics.cover; }, get tile(){ return rect && { rect, pic: pics.tile }; } };
    const draw = () => {
      if (!c || !this.clock || this.art !== art) return;
      art.t = t0 + this.clock.elapsed;
      if (rect && pics.tile) lift(from);
      if (spot) lift(cubo.el);
      try { c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); c.clearRect(0, 0, W, H); drawWindow(c, W, H, { ...art, tile: art.tile, land: pics.land, cover: pics.cover, grow: this.clock.elapsed / this.lead }); } catch { /* (the start goes on) */ }
    };
    if (under){ under.classList.add('zc-under'); root.appendChild(under); }
    root.appendChild(cv);
    document.body.appendChild(root);
    this.el = root;
    const lead = this.lead = FADE.secs; this.draw = draw;
    /* the clock: the sting is started from it, and "painted" is two frames after the window lands. Then the JS stops: nothing moves, so it may freeze while the camera starts. */
    this.clock = new ZoomClock(lead, { sting });
    let done; const ready = new Promise((r) => { done = r; });
    const run = this.run = { on: true, done };
    this.ready = ready;
    const finish = () => {
      run.on = false; if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
      if (under) drop(under);                                   /* (what it faded from is covered now) */
      run.done(true);
    };
    if (typeof requestAnimationFrame === 'function'){
      let last = performance.now();
      const step = (now) => {
        if (!run.on) return;
        const t = typeof now === 'number' ? now : performance.now();
        const dt = Math.max(0, (t - last) / 1000); last = t;
        this.clock.advance(dt); draw();
        if (this.clock.painted) finish(); else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    } else {
      /* (a page with no animation frames at all - the tests' little DOM - ticks the same clock from a timer) */
      this.fallback = setInterval(() => { if (!run.on) return; this.clock.advance(1 / 60); draw(); if (this.clock.painted) finish(); }, 1000 / 60);
    }
  },

  /* the game is being downloaded (own-games.js), 0..1: said under the window, once it has taken long enough to notice */
  getting(k){
    if (!this.el || !this.clock?.landed) return;
    if (k >= 1){ drop(this.note); return; }
    if (!this.note?.isConnected) this.el.appendChild(this.note = div('zc-get'));
    this.note.textContent = `Getting ${this.art.name}\u2026 ${Math.round(k * 100)}%`;
  },

  /* resolves once the window is in and painted; at once when there is none */
  landed(){ return this.el && this.ready ? this.ready : Promise.resolve(true); },
  /* the shell takes the picture over (ui/game-window.js WindowShow), from where Cubo had got to; the page's copy stays up until the shell has painted it (release(true)) */
  takeCover(){ return this.el && this.art; },

  /* the window goes: the standard fade (a screen that is not a round's start comes up: the line-up, the phones' join card), or at once */
  release(now = false){
    if (now) this.dropBack(); else this.reveal();
    const el = this.el; if (!el) return;
    this.el = null;
    for (const e of this.lifted.splice(0)) e.style.visibility = '';
    if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
    const run = this.run; this.run = null;
    if (now){ if (run) run.on = false; drop(el); return; }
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

  /* Straight from one screen to the next (0228): cover() holds a snapshot over everything while the next screen is built beneath it, and reveal() fades it away (PAGE_S). The way out of
     every game (Home, Back to Create) and Play again. No zoom, no sound. reveal() resolves when it is over. */
  cover(snap){
    this.release(true);
    if (!snap) return;
    const root = this.back = div('zoomveil back');
    snap.classList.add('zc-under'); root.appendChild(snap);
    document.body.appendChild(root);
  },
  reveal(){
    const root = this.back; if (!root) return Promise.resolve(true);
    this.back = null;
    void root.offsetWidth;                                    /* (its first look is settled, so the fade has something to start from) */
    root.classList.add('away');
    return new Promise((resolve) => { setTimeout(() => { drop(root); resolve(true); }, PAGE_MS + 80); });
  },
  dropBack(){ drop(this.back); this.back = null; },

  /* for stills and tests: stop the clock and put the window at T seconds after its landing (negative: before it) */
  seek(T){
    if (this.run) this.run.on = false;
    if (this.clock) this.clock.T = T;
    if (this.draw) this.draw();
  }
};
