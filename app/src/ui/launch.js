/* Going into a game, and coming back out (decision 0095, the owner-approved mock-ups docs/launch/zoom-mock/ and docs/launch/calm-mock/, 2026-12-03).

   The way in is one picture that grows: picking a tile makes THAT TILE's cover grow, smoothly (0.75 s), from its place on Home to fill the screen edge to edge. The rest of Home recedes under a
   veil. The Orlis launch sting strikes as it lands. The full-screen cover IS the loading screen (the game's art, full-bleed, with its own title lettering and a very slow drift) and stays until the
   camera is ready; then it softens into How to play's background (that part is the shell's, games/round-start.js, drawn from the same cover). The Orlis signature (the cubes, the logo)
   is for power-on only (ui/boot.js); a game launch never shows it.

     launch.begin({ g, from, url, name })  the zoom, at once. g: the game (its cover is made at full screen size: ui/cover-full.js); from: the tile's element (the zoom starts from its place;
                                           none: from the middle of the screen, fading in); url: a picture to use when there is no g (tests, odd callers). The sting plays once, here.
     launch.landed()      a promise: the cover has landed AND is painted (two animation frames after it landed) and its soft copy is made. main.js starts the camera only after it (0089).
     launch.held()        a promise: it has been held HOLD seconds after landing (so the cover is always seen, however quick the camera is)
     launch.takeCover()   the shell takes the picture over (the cover's canvases, its soft copy, the drift's scale now): the shell paints it on the game's canvas, then drops this one
     launch.drop()        the shell has painted the cover: the page's copy goes at once (the pictures are the same, so nothing jumps)
     launch.release(now)  the cover goes (a fade, or at once): for a screen that is not How to play (the line-up, the phones' join card)
     launch.snapshot()    the screen as it is now, to be shrunk away (the results stage, a paused game)
     launch.shrink({ snap, g, tile })     the way back: the snapshot shrinks into the game's tile on Home (0.65 s); Home un-dims. No tile on screen: it fades.
     launch.holdFrom(snap) / fadeFrom(ms) / dropFrom()   Play again: the results stage held over the round's start, then crossfaded away
     launch.seek(T)       (stills and tests) stop the clock and put the zoom at T seconds after its landing (negative: before it)

   Only transform, opacity and clip-path move, by the browser's own animation engine (the Web Animations API), so a blocked main thread cannot stop them. The corners: the cover is a full-screen
   element scaled down to the tile's size with a clip-path (an inset, with the tile's corner radius) that opens to the whole screen as it lands, so the corners go square exactly as the edges
   arrive. The cover's freeze safety (0089): once it has landed nothing on it is moved by JavaScript; its only motion is one compositor-only CSS drift (transform), so it keeps moving while
   the camera starts and the main thread is blocked. The shell may take the picture over only when the camera is ready.

   The clock (0089, kept): the sting is started from the zoom's own clock, which advances by each frame's time with the step capped (CAP, 1/30 s), so a stall of the main thread pauses it
   instead of skipping it, and nothing cancels the sting. Orlis's own transitions play whatever Windows' "Animation effects" says (0095); Settings > Calmer motion makes them crossfades
   (ui/motion.js): the zoom and the shrink become a 0.3 s fade, the drift stops.

   The power-on intro (ui/boot.js) is the Signature (below): its picture and clock, in the same file as it always was (decision 0089's signature, on white by 0094). */
import { songPlayer } from '../audio/songs.js';
import { STING_STRIKE } from '../audio/cues.js';
import { calmerMotion } from './motion.js';
import { fullCover } from './cover-full.js';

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



/* ======================= the tile zoom, the cover, and the way back (decision 0095) ======================= */
/* seconds: the tile grows to the screen; the way back; the crossfade of Calmer motion; the least the cover is held after landing; and the numbers of the look */
export const ZOOM = {
  secs: 0.75, back: 0.65, fade: 0.3, hold: 1.2,
  ease: 'cubic-bezier(.2,.8,.25,1.14)',          /* ease-out with a small overshoot (about 3 per cent) at the end */
  easeBack: 'cubic-bezier(.4,0,.2,1)',           /* the way back: ease in and out */
  veil: 0.62,                                    /* how dark the rest of Home goes (ink, opacity: no blur filter, Home's heat stays as in 0086) */
  away: 0.95,                                    /* ...and how much smaller it gets while it recedes */
  drift: 1.03, driftSecs: 16,                    /* the cover's very slow drift: 1.00 to 1.03 over this long, one compositor-only CSS animation */
  faceOut: 0.5, titleIn: [0.5, 0.9],            /* parts of the zoom: the tile's own name has gone by here; the cover's title fades in over these */
  soft: 11                                       /* the blur's size in the 1920 x 1080 picture: the same as the start screen's and the results stage's (round-start.js START.blurPx) */
};

/* where the full-size element starts, so that it exactly covers the tile: it is scaled to the tile's height (or width, whichever is the tighter) and its sides (or top and bottom) are
   clipped to the tile's shape, with the tile's corner radius (in the element's own units, so on screen it is the tile's). rect: the tile's box on screen; W, H: the screen. */
export function zoomGeometry(rect, W, H, radius = 0){
  const s0 = Math.max(rect.width / W, rect.height / H) || 1;
  const insX = Math.max(0, (W - rect.width / s0) / 2), insY = Math.max(0, (H - rect.height / s0) / 2);
  return { s0, insX, insY, tx: rect.left - insX * s0, ty: rect.top - insY * s0, r: radius / s0 };
}
const frameTransform = (g) => `translate(${g.tx.toFixed(2)}px, ${g.ty.toFixed(2)}px) scale(${g.s0.toFixed(5)})`;
const frameClip = (g) => `inset(${g.insY.toFixed(2)}px ${g.insX.toFixed(2)}px round ${g.r.toFixed(2)}px)`;
const IDENTITY = { transform: 'translate(0px, 0px) scale(1)', clipPath: 'inset(0px 0px round 0px)' };

const div = (cls, tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const canAnimate = (e) => !!e && typeof e.animate === 'function';
const screenSize = () => ({ W: Math.max(1, innerWidth || 1920), H: Math.max(1, innerHeight || 1080) });
/* the picture that is made for this screen's own shape (1920 wide), so nothing is cut or stretched */
const coverSize = (W, H) => ({ w: 1920, h: Math.max(800, Math.min(1600, Math.round(1920 * H / W))) });

/* The soft copy of the art (blurred 11 px in the 1920 x 1080 picture, made at half size: the blur is soft, so half size costs nothing you can see), made once, before the camera starts,
   so the cover can soften with two cheap draws and no per-frame filter. The art is drawn a little large (the blur must not pull the edge in from transparent). */
export function bakeSoft(art){
  try {
    if (!art || typeof document === 'undefined') return null;
    const cw = Math.max(2, Math.round(art.width / 2)), ch = Math.max(2, Math.round(art.height / 2));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
    const px = ZOOM.soft * cw / 1920;                      /* (11 px in a 1920 picture is 5.5 px in this half-size one) */
    const z = 1.06;
    c.save();
    if ('filter' in c) c.filter = `blur(${px.toFixed(2)}px)`;
    c.translate(cw / 2, ch / 2); c.scale(z, z); c.drawImage(art, -cw / 2, -ch / 2, cw, ch);
    c.restore();
    if (!('filter' in c)){                                  /* (a web view with no canvas filter: a few down-and-up steps soften it as well) */
      for (let k = 0; k < 3; k++){ const w = Math.max(2, Math.round(cw / 6)), h = Math.max(2, Math.round(ch / 6)); const t = document.createElement('canvas'); t.width = w; t.height = h; const tc = t.getContext('2d'); tc.drawImage(cv, 0, 0, w, h); c.clearRect(0, 0, cw, ch); c.drawImage(t, 0, 0, cw, ch); }
    }
    return cv;
  } catch { return null; }
}

/* The zoom's own clock and sting (decision 0089's rule, kept): it advances by each frame's time with the step capped (CAP), so a stall pauses it instead of skipping it; the sting is
   started once, when the clock reaches the strike (a hair early for the audio element's start-up), and nothing cancels it. T is seconds after the landing (negative before it). */
export class ZoomClock {
  constructor(lead = ZOOM.secs){
    this.lead = lead; this.T = -lead; this.stung = false; this.muted = false; this.after = 0;
    try { songPlayer.prepareShot(STING); } catch (e) { /* (no sound is no reason to stop) */ }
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
  /* it has landed */
  get landed(){ return this.T >= 0; }
  /* it has landed and two frames have gone by since (so the cover is painted) */
  get painted(){ return this.after >= 3; }
}

/* the tile's name and shade as they look on the tile, for the zoom to start from (the tile's own look gives way to the cover's lettering): the visible region's own box in the element's units */
function tileFace(tile, rect, geo){
  try {
    const box = `left:${geo.insX}px;top:${geo.insY}px;right:${geo.insX}px;bottom:${geo.insY}px`;
    /* a square tile (0100: Home's and All games') is one picture with its title lettering in it: the zoom starts from that very picture, cut to the tile's shape (the vacant cover when a pop-out is
       standing over it), and it gives way to the full-screen cover as the lettering of that comes in */
    if (tile.classList && tile.classList.contains('sq') && tile.classList.contains('covered')){
      const vac = tile.classList.contains('on') && tile.querySelector && tile.querySelector('.tvac');
      const src = (vac && vac.style && vac.style.backgroundImage) || (tile.style && tile.style.backgroundImage);
      if (src){ const f = div('zc-face zc-sq'); f.style.cssText = `${box};background:${src} center/cover no-repeat`; return f; }
    }
    const name = tile.querySelector && tile.querySelector('.hname'); if (!name) return null;
    const own = rect.width / (tile.offsetWidth || rect.width) || 1;           /* (the tile's own size on screen: it is lifted, 1.1) */
    const f = div('zc-face');
    f.style.cssText = box;
    if (tile.classList && tile.classList.contains('covered')) f.appendChild(div('zc-shade'));
    const b = div('', 'b'); b.textContent = name.textContent;
    const nr = name.getBoundingClientRect(), cs = getComputedStyle(name), fs = (parseFloat(cs.fontSize) || 36) * own / geo.s0;
    b.style.cssText = `left:${(nr.left - rect.left) / geo.s0}px;top:${(nr.top - rect.top) / geo.s0}px;width:${nr.width / geo.s0}px;font-size:${fs.toFixed(2)}px`;
    f.appendChild(b);
    return f;
  } catch { return null; }
}
const drop = (e) => { try { if (e && typeof e.remove === 'function') e.remove(); } catch { /* (gone already) */ } };
const driftScale = (pic) => { try { const m = /matrix\(([-\d.e]+)/.exec(getComputedStyle(pic).transform || ''); return m ? parseFloat(m[1]) || 1 : 1; } catch { return 1; } };

export const launch = {
  el: null, at: 0, g: null, layers: null, clock: null, run: null, ready: null, heldP: null, fallback: null, calm: false, back: null, pic: null, anims: [], soft: null, lead: ZOOM.secs,

  /* the sting has played for this launch */
  get played(){ return !!(this.clock && this.clock.stung); },
  /* the least wall time of a launch with no stutter: the zoom and the hold after it (for the stills' tools) */
  get minMs(){ return (this.lead + ZOOM.hold) * 1000; },

  begin({ g = null, from = null, url = null, name = '' } = {}){
    this.release(true); this.dropBack();
    const { W, H } = screenSize(), calm = this.calm = calmerMotion();
    const size = coverSize(W, H);
    this.g = g; this.layers = g ? fullCover(g, size) : null; this.soft = null;
    const root = div('zoomveil'), veil = div('zveil'), inn = div('zc-in'), pic = this.pic = div('zc-pic');
    /* the pictures: the art, the tile's own name (while it is a tile), and the cover with its title (fades in as it grows) */
    const L = this.layers;
    let art, cover = null;
    if (L){ art = L.art; cover = L.cover; for (const cv of [art, cover]){ cv.className = 'zc-art'; cv.removeAttribute('style'); } }
    else { art = div('zc-art zc-url'); if (url) art.style.backgroundImage = `url(${url})`; }
    pic.appendChild(art);
    /* where it starts: the tile, or (no tile) the middle of the screen */
    let geo = null, rect = null;
    if (from && from.getBoundingClientRect && !calm){
      rect = from.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4){
        const own = rect.width / (from.offsetWidth || rect.width) || 1;
        let r = 0; try { r = (parseFloat(getComputedStyle(from).borderTopLeftRadius) || 0) * own; } catch { r = 0; }
        geo = zoomGeometry(rect, W, H, r);
      }
    }
    const face = geo && from ? tileFace(from, rect, geo) : null;
    if (face) pic.appendChild(face);
    if (cover){ cover.classList.add('zc-title'); pic.appendChild(cover); }
    inn.appendChild(pic); root.append(veil, inn);
    document.body.appendChild(root);
    this.el = root; this.at = performance.now();
    const lead = this.lead = calm ? ZOOM.fade : ZOOM.secs;
    if (!calm) document.body.classList.add('zoomed');
    /* the animations (Web Animations: transform, clip-path and opacity, run by the browser, off the main thread) */
    const anims = this.anims = [];
    const add = (e, kf, o) => { if (!canAnimate(e)) return null; try { const a = e.animate(kf, { fill: 'both', ...o }); anims.push(a); return a; } catch { return null; } };
    const ms = lead * 1000;
    add(veil, [{ opacity: 0 }, { opacity: ZOOM.veil }], { duration: ms, easing: 'cubic-bezier(.1,.7,.3,1)' });      /* (quick: Home's edges, where it has shrunk away, are dark by then) */
    if (calm){
      add(inn, [{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
      if (cover) cover.style.opacity = 1;
    } else if (geo){
      add(inn, [{ transform: frameTransform(geo), clipPath: frameClip(geo) }, IDENTITY], { duration: ms, easing: ZOOM.ease });
      if (face) add(face, [{ opacity: 1 }, { opacity: 0 }], { duration: ms * ZOOM.faceOut, easing: 'linear' });
      if (cover){ cover.style.opacity = 0; add(cover, [{ opacity: 0 }, { opacity: 1 }], { duration: ms * (ZOOM.titleIn[1] - ZOOM.titleIn[0]), delay: ms * ZOOM.titleIn[0], easing: 'ease-in-out' }); }
    } else {
      /* no tile (a game tried from Create, a store preview): it grows from the middle of the screen, fading in */
      inn.style.transformOrigin = '50% 50%';
      add(inn, [{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'scale(1)' }], { duration: ms, easing: ZOOM.ease });
      if (cover) cover.style.opacity = 1;
    }
    /* the clock: the sting is started from it, and "painted" is two frames after it lands. Once painted the JS stops (the cover is the freeze screen). */
    this.clock = new ZoomClock(lead);
    let done; const ready = new Promise((r) => { done = r; });
    const run = this.run = { on: true, done };
    this.ready = ready;
    let heldDone; this.heldP = new Promise((r) => { heldDone = r; });
    const finish = () => {
      run.on = false; if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
      if (!calm) pic.classList.add('hold');                     /* (the slow drift starts: CSS only) */
      this.soft = this.layers ? bakeSoft(this.layers.art) : null;
      const left = Math.max(0, ZOOM.hold - this.clock.T);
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

  /* resolves once the cover has landed, is painted, and its soft copy is made; at once when there is no launch cover */
  landed(){ return this.el && this.ready ? this.ready : Promise.resolve(true); },
  /* resolves once the cover has been there for the least time (ZOOM.hold after landing); at once when there is none */
  held(){ return this.el && this.heldP ? this.heldP : Promise.resolve(true); },

  /* The shell takes the picture over (How to play's background): the cover's canvases, the soft copy, and where the drift has got to. null: nothing to take (a launch with no picture of
     its own, or none at all). The page's copy stays up until the shell has painted the same picture (drop()). */
  takeCover(){
    const L = this.layers; if (!this.el || !L) return null;
    return { art: L.art, cover: L.cover, soft: this.soft || bakeSoft(L.art), w: L.w, h: L.h,
      scale: this.calm ? 1 : driftScale(this.pic), rate: this.calm ? 0 : (ZOOM.drift - 1) / ZOOM.driftSecs };
  },
  drop(){ this.release(true); },

  /* the cover goes: a fade (a screen that is not How to play comes up), or at once */
  release(now = false){
    const el = this.el; if (!el) return;
    this.el = null; this.pic = null;
    if (this.fallback){ clearInterval(this.fallback); this.fallback = null; }
    const run = this.run; this.run = null;
    document.body.classList.remove('zoomed');
    if (now){ if (run) run.on = false; for (const a of this.anims) { try { a.cancel(); } catch { /* (gone) */ } } this.anims = []; drop(el); return; }
    el.classList.add('away');
    setTimeout(() => { if (run) run.on = false; drop(el); }, 800);
  },

  /* ---- the way back ---- */
  /* the screen as it is now (the results stage, a paused game): the game's canvas, copied, and the page's own things, cloned. It is shrunk away into the tile. */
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

  /* The snapshot shrinks into the game's tile (0.65 s, the zoom reversed); Home, built beneath it, un-dims as it lands. tile: the tile's element on the Home that was just built, or null (it is
     not on screen): then the snapshot simply fades (and gets a little smaller). Calmer motion: a 0.3 s crossfade. Resolves when it is over. */
  shrink({ snap = null, g = null, tile = null } = {}){
    this.release(true); this.dropBack();
    const { W, H } = screenSize(), calm = calmerMotion();
    const root = this.back = div('zoomveil back'), veil = div('zveil'), inn = div('zc-in'), pic = div('zc-pic');
    veil.style.opacity = ZOOM.veil;
    const L = g ? fullCover(g, coverSize(W, H)) : null;
    if (L){ L.art.className = 'zc-art'; L.art.removeAttribute('style'); pic.appendChild(L.art); }
    /* where it shrinks to: the tile where Home has put it (Home's own entrance is switched off so the box is the final one) */
    let geo = null, rect = null;
    const home = (tile && tile.closest && tile.closest('.screen')) || document.querySelector('#ui > .screen.home');
    if (home){ home.style.animation = 'none'; home.style.transition = 'none'; }
    if (tile && tile.getBoundingClientRect && !calm){
      rect = tile.getBoundingClientRect();
      if (rect.width > 4 && rect.height > 4 && rect.right > 0 && rect.bottom > 0 && rect.left < W && rect.top < H){
        const own = rect.width / (tile.offsetWidth || rect.width) || 1;
        let r = 0; try { r = (parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0) * own; } catch { r = 0; }
        geo = zoomGeometry(rect, W, H, r);
      }
    }
    const face = geo ? tileFace(tile, rect, geo) : null;
    if (face){ face.style.opacity = 0; pic.appendChild(face); }
    if (snap){ snap.classList.add('zc-fade'); pic.appendChild(snap); }
    inn.appendChild(pic); root.append(veil, inn);
    document.body.appendChild(root);
    if (!calm) document.body.classList.add('zoomed');
    try { void document.body.offsetWidth; } catch { /* (no layout in the tests' little DOM) */ }
    if (home) home.style.transition = '';                       /* (Home was put at its receded size at once; now its transition is back, and un-dimming it is animated) */
    const lead = calm ? ZOOM.fade : geo ? ZOOM.back : 0.45, ms = lead * 1000;
    const anims = this.anims = [];
    const add = (e, kf, o) => { if (!canAnimate(e)) return null; try { const a = e.animate(kf, { fill: 'both', ...o }); anims.push(a); return a; } catch { return null; } };
    add(veil, [{ opacity: ZOOM.veil }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out' });
    if (calm){
      add(inn, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out' });
    } else if (geo){
      add(inn, [IDENTITY, { transform: frameTransform(geo), clipPath: frameClip(geo) }], { duration: ms, easing: ZOOM.easeBack });
      if (snap) add(snap, [{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.5, easing: 'ease-in-out' });
      if (face) add(face, [{ opacity: 0 }, { opacity: 1 }], { duration: ms * 0.4, delay: ms * 0.55, easing: 'ease-in-out' });
    } else {
      inn.style.transformOrigin = '50% 50%';
      add(inn, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.94)' }], { duration: ms, easing: ZOOM.easeBack });
    }
    document.body.classList.remove('zoomed');                  /* (Home comes back up: its own transition, in clean.css) */
    return new Promise((resolve) => {
      let over = false;
      const end = () => { if (over) return; over = true; if (this.back === root) this.back = null; drop(root); this.anims = []; resolve(true); };
      setTimeout(end, ms + 60);
    });
  },
  /* Play again: the results stage is held (a copy of it, over everything) while the round's own screens are made under it, then it crossfades to the blurred world (PAGE_MS, ease-out); the blur
     then clears as it always did. A cut from the stage to the world was the one hard edge on that path (transition audit, 2026-12-06). */
  holdFrom(snap){
    this.dropFrom();
    if (!snap) return;
    const root = this.again = div('zoomveil again'); root.style.pointerEvents = 'none';
    root.appendChild(snap); document.body.appendChild(root);
  },
  fadeFrom(ms){
    const root = this.again; if (!root) return;
    this.again = null;
    const a = canAnimate(root) ? (() => { try { return root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'both' }); } catch { return null; } })() : null;
    setTimeout(() => drop(root), ms + 60);
    if (!a){ root.style.transition = 'opacity ' + ms + 'ms ease-out'; root.style.opacity = '0'; }
  },
  dropFrom(){ const r = this.again; this.again = null; drop(r); },
  dropBack(){ const b = this.back; this.back = null; if (b){ for (const a of this.anims) { try { a.cancel(); } catch { /* (gone) */ } } this.anims = []; drop(b); } },

  /* for stills and tests: stop the clock and put the zoom at T seconds after its landing (negative: before it) */
  seek(T){
    if (this.run) this.run.on = false;
    if (this.clock) this.clock.T = T;
    const ms = Math.max(0, (T + this.lead) * 1000);
    for (const a of this.anims){ try { a.pause(); a.currentTime = ms; } catch { /* (no animation to set) */ } }
  }
};
