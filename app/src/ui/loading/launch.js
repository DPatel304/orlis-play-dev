/* Going into a game, and coming back out (decisions 0228 and 0230; the owner, 2026-12-23: "This transition looks great! Build it").

   The way in, for every game (built-in, LABS, sandboxed, downloaded, made in Create) and from every screen: the tile that was picked grows into a big window on Home's own land, with the game's
   name over it and Cubo beside it (game-window.js draws it). The Orlis launch sting strikes as it lands. It stays, unmoving, until the camera is ready; then the shell paints the same
   picture on the game's canvas and carries on from there: the game plays itself in the window, and the window grows into the game.
   Play again and the way out (Home, Back to Create): the screen as it was fades straight into the next one, built beneath it. The Orlis signature (the cubes' hops) is for power-on only (ui/intro/intro.js).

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
   of skipping them, and nothing cancels the sting. The way back is a fade by the browser's own animation engine. */
import { cuboSpot } from '../../toolbox/avatar-art.js';
import { StingClock } from '../../audio/launch-sting.js';
import { calmerMotion } from '../../toolbox/motion.js';
import { PAGE_MS } from '../../toolbox/transition.js';
import { drawWindow, loadPictures } from './game-window.js';
import { account } from '../../services/account.js';
import { dressOf } from '../../services/gifts.js';

/* ======================= the way into a game and back out (decisions 0117, 0228) ======================= */
/* seconds: the tile grows into the window (0230); the fades are the standard page crossfade (toolbox/transition.js) */
export const FADE = { secs: 0.75 };

const div = (cls, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const screenSize = () => ({ W: Math.max(1, innerWidth || 1920), H: Math.max(1, innerHeight || 1080) });

/* The launch's clock and sting: T is seconds after the window has landed (negative before) */
export class ZoomClock extends StingClock {
  constructor(lead = FADE.secs, o = {}){ super(lead, o); this.step(); }
  step(){ super.step(); if (this.T >= 0) this.after++; }
  /* the window is in its place */
  get landed(){ return this.T >= 0; }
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
  /* the shell takes the picture over (ui/loading/game-window.js WindowShow), from where Cubo had got to; the page's copy stays up until the shell has painted it (release(true)) */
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
