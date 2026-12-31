/* The standard START of every round (decision 0091), the mirror of the ending (0087, 0088).

   First round of a game:  the window on the game (How to play, timed, it never waits for anyone: ui/loading/game-window.js, 0230)  ->  Ready... Set... GO!  ->  play.
   Play again, or after the song picker:  Ready... Set... GO! (about 2 s) over the round's own world, softly blurred; on GO only the blur clears.
   A game with an entrance (`entrance`: seconds): once the window has grown into the round, its players come on before Ready... The game draws it: `inst.entering` is how far into it we are (s), null outside it.
     Only after How to play, so Play again starts at once.
   A game with its own countdown (Rocket Race, 0085: `ownStart: true`): its countdown is the GO (no Ready, Set, GO!).

   Ready... Set... GO! stamp in with the lettering of "Finished!", three rising beeps and a bright horn on GO. THE GAME'S CLOCK, ITS SONG AND ITS MUSIC START on GO: until then the shell does not
   step the game at all, so nobody can score.

   Everything that decides something is pure and testable without a screen: timesFor (the timeline), StartRun (the clock and its sounds), howOf (what How to play shows), Opening (the first
   hint is not shown again over the opening of play; the first move card is, 0109), armsBigger, and drawStart*, which paint one frame as a pure function of the run's time. Laid out on a
   1920 x 1080 picture, scaled to the window. */
import { color as pal, alpha as palAlpha } from './assets/palette.js';
import { POSES } from './figure.js';
import { lettering, DESIGN_W, DESIGN_H } from './results-stage.js';

/* ---------- the named numbers (seconds unless said) ---------- */
export const START = {
  gap: 0.7,                  /* Ready... and Set... each hold this long; GO! is on its own timing */
  lineAt: 0.7,               /* the hint line appears this long in (and Cubo says it) */
  step: 2.6,                 /* (0197) each step of a game with more than one rule: How to play shows them one after another, this long each (or its own `secs`) */
  againReady: 0.35,          /* play again: Ready... begins this long after the world appears (the world blurs in over the same time) */
  coverOut: 0.7,             /* on GO the blur clears into the live game this slowly, on a gentle curve (0118) */
  lightVeil: 0.4,            /* (0194) the white wash over the blurred world behind Ready, Set, GO! (light, so it reads as the game, softly) */
  goShown: 0.5,              /* GO! stays this long, then lifts away (0.85 s until the playtest, 2026-12-16: a faded GO! hung over the first second of play) */
  goLift: 0.25,              /* ...over this long */
  back: 3,                   /* (0302) 3, 2, 1 after a pause: a second each */
  clear: 0.4,                /* the clock and the faces come in this fast on GO */
  winStill: 5.4, winStillA: 0.45, winZoom: 0.85, winRest: 0.1,   /* (0230) the window on the game: the preview until winStill, the round's first picture settles in it, it grows to the whole screen, a breath */
  blurPx: 11,                /* the same blur as the results stage's */
  stamp: { ready: 0.92, set: 1.0, go: 1.32 },   /* the lettering's size next to "Finished!" */
};
const LETTERS = 540;           /* where Ready... Set... GO! stamp in: the middle of the picture */
/* The copied arms read bigger than the child's own (owner: the mock's reach was too subtle from a sofa): each arm's direction, measured from straight down,
   is multiplied by this (so a raised arm goes higher and an arm held out sideways comes up; straight down stays down), and the avatar is a little bigger than the mock's. */
export const ARM_GAIN = 1.7;

/* ---------- the timeline ---------- */
/* The moments of a start, in seconds since the world appeared. how: the window on the game comes first (lines: the rules it shows, one after another). own: the game has its own countdown,
   so its GO is the end of How to play (or at once, with none). Every other moment is derived, so a test can name them. */
export function timesFor({ how = true, own = false, lines = [{}], entrance = 0 } = {}){
  const still = Math.max(START.winStill, lineFrom(lines, lines.length)), zoom = still + START.winStillA;
  const enter = zoom + START.winZoom + START.winRest, ready = how ? enter + entrance : own ? 0 : START.againReady;
  if (own) return { still, zoom, enter, ready, set: ready, go: ready, done: ready + START.clear };
  const set = ready + START.gap, go = set + START.gap;
  return { still, zoom, enter, ready, set, go, done: go + START.goShown + START.goLift };
}

/* a move Cubo can show: one of the drawn ones by its name, or a pose of the game's own (avatar-art.js cuboFigure's: { of, arms, legs, rot }) */
const known = (m) => m?.of || (typeof m === 'string' && POSES[m]) ? m : null;
/* What How to play shows for a game: { move, text } (either may be null). The game's own `howTo()` if it has one, else its first move card and its first words,
   as they are at the start of a round. A move that is not a card (or no move) draws no card; no words, no line. */
export function howOf(inst){
  if (!inst) return { move: null, text: null };
  let h = null;
  try { h = typeof inst.howTo === 'function' ? inst.howTo() : null; } catch { h = null; }
  if (h === false) return { move: null, text: null };
  let move = h && h.move !== undefined ? h.move : undefined, text = h && h.text !== undefined ? h.text : undefined;
  if (move === undefined){ try { move = typeof inst.card === 'function' ? inst.card() : null; } catch { move = null; } }
  if (text === undefined){ try { const s = typeof inst.hud === 'function' ? inst.hud() : null; text = s && s.words && s.words.text; } catch { text = null; } }
  move = known(move);
  text = typeof text === 'string' && text.trim() ? text.trim() : null;
  const out = { move, text, icon: h && typeof h.icon === 'string' ? h.icon : (() => { try { const s = inst.hud && inst.hud(); return s && s.words && s.words.icon || ''; } catch { return ''; } })() };
  const quiet = (h?.quiet || typeof inst.teach === 'function') && { quiet: true }; Object.assign(out, quiet, h?.at != null && { at: h.at }, h?.side && { side: h.side });      /* (0298) a game that teaches by showing: its lines are said, not written */
  /* (0197) a game with more than one rule: howTo().steps, [{ move, text, secs, side: which way to lean just now }], shown one after another */
  if (h && Array.isArray(h.steps) && h.steps.length > 1) out.steps = h.steps.map(st => ({ ...st, ...quiet, move: known(st.move) }));
  return out;
}

/* (0197) the lines How to play says, in order (a game with steps: each step's), when line n begins, and which one is showing at t */
export const linesOf = (hw) => hw.steps || [hw];
export const lineFrom = (lines, n) => lines.slice(0, n).reduce((t, l) => t + (l.secs || START.step), START.lineAt);
/* what the window shows at t: that line, and for how long it has (at; a game may say so itself, to keep Cubo in time with it) */
export const lineAt = (t, hw) => { const lines = linesOf(hw), n = stepAt(t, lines); return { at: t - lineFrom(lines, n), ...lines[n] }; };
export const stepAt = (t, lines) => Math.max(0, lines.findLastIndex((_, n) => t >= lineFrom(lines, n)));

/* ---------- the clock of a start, and its sounds ---------- */
/* sound: { whoosh, readyBeep(n 1..3), goHorn }: sfx has them all; a test passes a recorder. */
export class StartRun {
  /* wait: the clock stands (just before the window's last picture, or before Ready...) until open(): hands up to play, 0285 */
  constructor({ how = true, own = false, sound = null, lines = [{}], blurred = false, wait = false, entrance = 0 } = {}){
    this.how = how; this.entrance = how ? entrance : 0; this.own = own; this.sound = sound || {};
    this.blurred = blurred;                                            /* (the world is blurred from the first frame: the end of the last round is still fading away over it) */
    this.times = timesFor({ how, own, lines, entrance });
    this.waited = wait;                                                /* (a game with its own countdown stands blurred while it waits) */
    this.waitAt = wait ? (how ? this.times.still : this.times.ready) - 0.001 : null;
    this.t = wait ? Math.min(0, this.waitAt) : 0; this.age = 0; this.fired = new Set();
    this.hw = { move: null, text: null };                              /* what How to play shows (the shell keeps it up to date until GO) */
  }
  /* how far into the game's entrance (s; 0 while the window grows into it), null when there is none now */
  get entering(){ return this.entrance && this.t >= this.times.still && this.t < this.times.ready ? Math.max(0, this.t - this.times.enter) : null; }
  /* GO has happened: from here the game's clock runs, its song and music play, and nobody can join */
  get went(){ return this.t >= this.times.go; }
  /* the whole start is over: nothing of it is drawn any more */
  get done(){ return this.t >= this.times.done; }
  say(name, ...a){ if (this.fired.has(name)) return false; this.fired.add(name); try { this.sound[name]?.(...a); } catch (e){ /* (no sound is no reason to stop) */ } return true; }
  /* advance by dt (a paused game never calls this). Returns true on the frame GO happens. */
  step(dt){
    const was = this.went, T = this.times;
    this.age += dt; this.t = Math.min(this.t + dt, this.waitAt ?? Infinity);
    if (this.how && this.t >= T.zoom) this.say('whoosh');           /* (the window grows) */
    if (!this.own){
      if (this.t >= T.ready) this.say('ready', 1);
      if (this.t >= T.set) this.say('set', 2);
      if (this.t >= T.go){ this.say('go', 3); this.say('horn'); }
    }
    return !was && this.went;
  }
  open(){ if (this.waitAt != null){ this.t = Math.max(this.t, this.waitAt); this.waitAt = null; } }
  /* sounds by their sfx names */
  static soundOf(sfx){
    return { whoosh: () => sfx.whoosh?.(), ready: (n) => sfx.readyBeep?.(n), set: (n) => sfx.readyBeep?.(n), go: (n) => sfx.readyBeep?.(n), horn: () => sfx.goHorn?.() };
  }
  /* the world's blur and wash (0..1) behind Ready, Set, GO!: in over againReady, gently out from GO. None after the window: it has landed on the game itself */
  get veil(){
    if (this.how || this.own && !this.waited) return 0;
    return (this.blurred ? 1 : easeOut(this.t / START.againReady)) * (1 - smooth((this.t - this.times.go) / (this.own ? START.clear : START.coverOut)));
  }
  /* the HUD (clock, faces) comes in as the world clears */
  get hudAlpha(){ return this.t < this.times.go ? 0 : easeOut((this.t - this.times.go) / START.clear); }
}

/* ---------- the first words and move are not shown again over the opening of play ---------- */
/* How to play showed the game's first words (`how`). In the opening of play the shell does not draw them again while they are still those words; as soon as the game says DIFFERENT words
   they are free. The first MOVE CARD is held back the same way when the window played the game (`previewed`, 0233): it comes back once the game asks for something else, as a new move later in the round does. */
export class Opening {
  constructor(how, previewed = false){
    this.move = previewed && how && how.move || null;
    this.text = how && how.text || null;
    this.textFree = !this.text;
  }
  /* the game's hud() answer, without the words that How to play already showed */
  words(spec){
    if (this.textFree || !spec || !spec.words) return spec;
    const t = spec.words.text;
    if (t === this.text) return { ...spec, words: null };
    if (t) this.textFree = true;
    return spec;
  }
  /* the game's card() answer, without the move the window already showed */
  card(want){
    if (want && want === this.move) return null;
    this.move = null;
    return want;
  }
}

/* ---------- the avatars copy the child, bigger ---------- */
/* The same pose with every arm's direction exaggerated by `gain` (elbow and wrist moved about the shoulder). lm: landmarks in the 1920 x 1080 picture (from standLandmarks). */
export function armsBigger(lm, gain = ARM_GAIN, W = DESIGN_W, H = DESIGN_H){
  if (!lm) return lm;
  const out = lm.map(p => ({ ...p }));
  for (const [sh, el, wr] of [[11, 13, 15], [12, 14, 16]]){
    const s = out[sh], e = out[el], w = out[wr]; if (!s || !e || !w) continue;
    const P = (p) => [p.x * W, p.y * H];
    const [sx, sy] = P(s), [ex, ey] = P(e), [wx, wy] = P(w);
    const turn = (dx, dy) => {                       /* the direction's angle from straight down (0 .. +-pi), multiplied, kept inside a half turn */
      const len = Math.hypot(dx, dy); if (len < 1e-6) return [dx, dy];
      let a = Math.atan2(dx, dy) * gain; a = Math.max(-Math.PI * 0.98, Math.min(Math.PI * 0.98, a));
      return [Math.sin(a) * len, Math.cos(a) * len];
    };
    const [ux, uy] = turn(ex - sx, ey - sy);         /* the upper arm */
    const [vx, vy] = turn(wx - ex, wy - ey);         /* the forearm */
    e.x = (sx + ux) / W; e.y = (sy + uy) / H;
    w.x = (sx + ux + vx) / W; w.y = (sy + uy + vy) / H;
  }
  return out;
}

/* ---------- small helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };     /* (a gentle in and out: no steep middle) */

/* a canvas of its own for the lettering (lettering() sets its own opacity for the stamp, so it is drawn on a layer that is faded and moved) */
let layer = null;
function layerCanvas(W, H){
  try {
    if (!layer || layer.width !== W || layer.height !== H) layer = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
    return layer && layer.getContext && layer.getContext('2d') ? layer : null;
  } catch { return null; }
}

/* the picture's scale and corner for a window (W, H) */
const frameOf = (W, H) => { const k = Math.min(W / DESIGN_W, H / DESIGN_H); return { k, ox: (W - DESIGN_W * k) / 2, oy: (H - DESIGN_H * k) / 2 }; };

/* ---------- the drawing ---------- */
/* The WORLD, blurred and washed by `veil` (0..1): behind Ready, Set, GO!, and under the pause card. backdrop: a picture of the live game, or null. It stays exactly where the game has it, so when
   the blur clears nothing moves (the owner, 2026-12-23: "why do we zoom out slightly? I'd rather games just start on the beginning screen"). light: a light wash, else a dark one. */
export function drawStartWorld(c, W, H, veil, { backdrop = null, light = false } = {}){
  if (backdrop){
    const bl = START.blurPx * (W / DESIGN_W) * veil;
    c.drawImage(backdrop, 0, 0, W, H);                       /* (under the blurred copy, whose edges fade to nothing) */
    if ('filter' in c && bl > 0.1){ c.save(); c.filter = `blur(${bl.toFixed(2)}px)`; c.drawImage(backdrop, 0, 0, W, H); c.restore(); }
  } else { c.fillStyle = pal('night.shade'); c.fillRect(0, 0, W, H); }
  for (const [wash, a] of light ? [['earth.snow', START.lightVeil]] : [['shade.paper', 0.16], ['shade.ink', 0.34]]){ c.fillStyle = palAlpha(wash, a * veil); c.fillRect(0, 0, W, H); }
}

/* One big word, `age` seconds after it stamped in, on the design's own scale (sk: its size, a: how much of it shows, dy: how far it has moved) */
function say(c, text, age, sk, a, dy = 0){
  if (a <= 0) return;
  const lay = layerCanvas(DESIGN_W, DESIGN_H);
  c.save(); c.globalAlpha *= a;
  if (lay){
    const l = lay.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, DESIGN_W, DESIGN_H);
    lettering(l, DESIGN_W, DESIGN_H, age, text, LETTERS, sk); c.drawImage(lay, 0, dy);
  } else { c.translate(0, dy); lettering(c, DESIGN_W, DESIGN_H, age, text, LETTERS, sk); }
  c.restore();
}

/* 3, 2, 1 after a pause (0302), over the game standing still: left counts down from START.back, a number a second */
export function drawCountBack(c, W, H, left){
  const { k, ox, oy } = frameOf(W, H), n = Math.ceil(left), age = n - left;
  c.save(); c.translate(ox, oy); c.scale(k, k);
  say(c, String(n), age, START.stamp.go, clamp((1 - age) / 0.1));
  c.restore();
}

/* Ready... Set... GO!, over the world and the HUD, each stamping in over the one before, in the lettering of "Finished!" (GO! the biggest). Each word is gone before the next one stamps in. */
export function drawStartOver(c, W, H, run){
  const { k, ox, oy } = frameOf(W, H), t = run.t, T = run.times; if (T.ready === T.go) return;
  c.save(); c.translate(ox, oy); c.scale(k, k);
  if (t >= T.ready && t < T.set) say(c, 'Ready…', t - T.ready, START.stamp.ready, clamp((T.set - t) / 0.1));
  if (t >= T.set && t < T.go) say(c, 'Set…', t - T.set, START.stamp.set, clamp((T.go - t) / 0.1));
  if (t >= T.go){
    const lift = clamp((t - T.go - START.goShown) / START.goLift);
    say(c, 'GO!', t - T.go, START.stamp.go, 1 - easeOut(lift), -lift * 70);
  }
  c.restore();
}

/* The live game, drawn small into a picture of its own each frame (the blur is soft, so half size costs nothing you can see): the world behind How to play and Ready... Set... GO!.
   draw(c, W, H) paints the game; returns the picture (a canvas), or null when one cannot be made. */
export function backdropPainter(){
  let off = null, offC = null, at = -1e9;
  /* hold: seconds an earlier picture may be reused (a blurred world before GO need not be redrawn every frame; a 3D game's world is costly) */
  return (W, H, draw, hold = 0) => {
    try {
      const w = Math.max(2, Math.round(W / 2)), h = Math.max(2, Math.round(H / 2)), now = performance.now();
      if (off && off.width === w && off.height === h && now - at < hold * 1000) return off;
      at = now;
      if (!off || off.width !== w || off.height !== h){ off = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!off) return null; off.width = w; off.height = h; offC = off.getContext('2d'); }
      if (!offC) return null;
      offC.setTransform(w / W, 0, 0, h / H, 0, 0); offC.clearRect(0, 0, W, H);
      draw(offC, W, H);
      return off;
    } catch { return null; }
  };
}
