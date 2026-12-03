/* The standard START of every round (decision 0091), the mirror of the ending (0087, 0088).

   First round of a game:  How to play (about 5 s, timed, it never waits for anyone)  ->  Ready... Set... GO!  ->  play.
   Play again:             Ready... Set... GO! over the blurred world (about 2.5 s)  ->  play.
   A game with its own countdown (Rocket Race, 0085: `ownStart: true`): How to play, and then ITS countdown is the GO (no Ready, Set, GO!).

   How to play: the game's world drawn live behind the same blur and veil as the results stage, its name in the title style, the big move card animating the
   game's first move, the game's one-line hint, and along the bottom each child who is there, as an avatar copying them through the camera (the arms read
   bigger than the child's own: ARM_GAIN). Ready... Set... GO! stamp in with the lettering of "Finished!", three rising beeps and a bright horn on GO. On GO the
   blur clears, everything flies away, THE GAME'S CLOCK, ITS SONG AND ITS MUSIC START: until then the shell does not step the game at all, so nobody can score.

   Everything that decides something is pure and testable without a screen: timesFor (the timeline), StartRun (the clock and its sounds), howOf (what How to
   play shows), Opening (the first move card and hint are not shown again over the opening of play), armsBigger, and drawStart*, which paint one frame as a
   pure function of the run's time. It is a port of the owner-approved mock-up (docs/round-start/mock/start.mjs). All sizes are in a 1920 x 1080 picture,
   scaled to the window. */
import { color as pal, alpha as palAlpha } from './assets/palette.js';
import { body, blinkAt, figure } from '../ui/avatar-art.js';
import { drawCard, POSES } from './figure.js';
import { sayBubble, hud } from './hud.js';
import { lettering, standLandmarks, FONT, DESIGN_W, DESIGN_H } from './results-stage.js';

/* ---------- the named numbers (seconds unless said) ---------- */
export const START = {
  gap: 0.7,                  /* Ready... and Set... each hold this long; GO! is on its own timing */
  howReady: 5.4,             /* how long How to play lasts: Ready... begins this long after the world appears (the name drops in at 0.25 s, so about 5 s of it) */
  howFadeIn: 0.55,           /* the world blurs in over this long (out of the launch cover's dark) */
  againReady: 0.35,          /* play again: Ready... begins this long after the world appears (the world blurs in over the same time) */
  goShown: 0.85,             /* GO! stays this long, then lifts away */
  goLift: 0.35,              /* ...over this long */
  clear: 0.4,                /* the blur and veil clear this fast on GO */
  away: 0.5,                 /* the name, card, line and avatars fly away this fast */
  dock: 0.5,                 /* how long the name, card and line take to move up and shrink when Ready... begins */
  blurPx: 11,                /* the same blur as the results stage's */
  riseAt: 0.7,               /* the avatars begin to rise this long after the world appears (the first; each next one a little later) */
  riseStep: 0.12, rise: 0.6,
  stamp: { ready: 0.92, set: 1.0, go: 1.32 },   /* the lettering's size next to "Finished!" */
};
export const SIZE = {        /* the 1920 x 1080 picture */
  nameY: [100, 58], nameS: [104, 70],            /* the game's name: [How to play, docked] */
  cardK: [330, 190], cardY: [350, 200],          /* the move card's side and middle */
  lineY: [602, 365], lineS: [2.0, 1.4],          /* the hint line's middle and scale (docked a little higher than the mock's, so GO!'s overshoot never touches it) */
  lettersHow: 592, lettersAgain: 540,            /* where Ready... Set... GO! stamp in (the middle of the picture when there is no How to play above it) */
  avatar: 255, base: 950, tagY: 1022, spacing: 480, maxRow: 1620,
};
/* The copied arms read bigger than the child's own (owner: the mock's reach was too subtle from a sofa): each arm's direction, measured from straight down,
   is multiplied by this (so a raised arm goes higher and an arm held out sideways comes up; straight down stays down), and the avatar is a little bigger than the mock's. */
export const ARM_GAIN = 1.7;

/* ---------- the timeline ---------- */
/* The moments of a start, in seconds since the world appeared. how: a How to play comes first. own: the game has its own countdown, so its GO is the end of How to play
   (or at once, with no How to play). Every other moment is derived, so a test can name them. */
export function timesFor({ how = true, own = false } = {}){
  const fadeIn = how ? START.howFadeIn : own ? 0 : START.againReady;
  const ready = how ? START.howReady : own ? 0 : START.againReady;
  if (own){
    const go = ready;
    return { how, own, fadeIn, ready: go, set: go, go, done: go + START.away };
  }
  const set = ready + START.gap, go = set + START.gap;
  return { how, own, fadeIn, ready, set, go, done: go + START.goShown + START.goLift };
}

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
  move = typeof move === 'string' && (POSES[move] || move === 'stomp') ? move : null;
  text = typeof text === 'string' && text.trim() ? text.trim() : null;
  return { move, text, icon: h && typeof h.icon === 'string' ? h.icon : (() => { try { const s = inst.hud && inst.hud(); return s && s.words && s.words.icon || ''; } catch { return ''; } })() };
}

/* ---------- the clock of a start, and its sounds ---------- */
/* sound: { whoosh, readyBeep(n 1..3), goHorn }: sfx has them all; a test passes a recorder. */
export class StartRun {
  constructor({ how = true, own = false, sound = null } = {}){
    this.how = how; this.own = own; this.sound = sound || {};
    this.times = timesFor({ how, own });
    this.t = 0; this.fired = new Set(); this.arrived = new Map();       /* seat -> when its avatar began to rise */
    this.hw = { move: null, text: null };                              /* what How to play shows (the shell keeps it up to date until GO) */
  }
  /* GO has happened: from here the game's clock runs, its song and music play, and nobody can join */
  get went(){ return this.t >= this.times.go; }
  /* the whole start is over: nothing of it is drawn any more */
  get done(){ return this.t >= this.times.done; }
  say(name, ...a){ if (this.fired.has(name)) return false; this.fired.add(name); try { this.sound[name]?.(...a); } catch (e){ /* (no sound is no reason to stop) */ } return true; }
  /* one avatar's arrival (a child seen during How to play): it rises when it is first told of, the first ones in order */
  arrive(seat, order = 0){
    if (this.arrived.has(seat)) return;
    const first = this.t < START.riseAt + 0.5;
    this.arrived.set(seat, first ? START.riseAt + order * START.riseStep : this.t);
  }
  /* advance by dt (a paused game never calls this). Returns true on the frame GO happens. */
  step(dt){
    const was = this.went, T = this.times;
    this.t += dt;
    if (this.how && this.t >= START.riseAt) this.say('whoosh');
    if (!this.own){
      if (this.t >= T.ready) this.say('ready', 1);
      if (this.t >= T.set) this.say('set', 2);
      if (this.t >= T.go){ this.say('go', 3); this.say('horn'); }
    }
    return !was && this.went;
  }
  /* sounds by their sfx names */
  static soundOf(sfx){
    return { whoosh: () => sfx.whoosh?.(), ready: (n) => sfx.readyBeep?.(n), set: (n) => sfx.readyBeep?.(n), go: (n) => sfx.readyBeep?.(n), horn: () => sfx.goHorn?.() };
  }
  /* the world's blur and veil (0..1): in over fadeIn, out over `clear` from GO */
  get veil(){
    const T = this.times, into = T.fadeIn > 0 ? easeOut(this.t / T.fadeIn) : 0, clear = this.t < T.go ? 0 : easeOut((this.t - T.go) / START.clear);
    return into * (1 - clear);
  }
  /* 0 before GO, 1 when the name, card, line and avatars have gone */
  get away(){ return this.t < this.times.go ? 0 : easeIn((this.t - this.times.go) / START.away); }
  /* the HUD (clock, faces) comes in as the world clears */
  get hudAlpha(){ return this.t < this.times.go ? 0 : easeOut((this.t - this.times.go) / START.clear); }
}

/* ---------- the first move card and hint are not shown again over the opening of play ---------- */
/* How to play showed the game's first move and its first words (`how`). In the opening of play the shell does not draw them again: the move card stays away while the game still asks
   for that same move, the words while they are still those words. As soon as the game asks for a DIFFERENT move or says DIFFERENT words, they are free: from then on
   cards and words slide in as they always did (Leaf Pile's jump, Rocket Race's other heats, a freeze). */
export class Opening {
  constructor(how){
    this.move = how && how.move || null; this.text = how && how.text || null;
    this.moveFree = !this.move; this.textFree = !this.text;
  }
  /* the move the shell should draw a card for, given what the game wants now (a string, or null for none) */
  card(want){
    if (this.moveFree) return want;
    if (want && want !== this.move){ this.moveFree = true; return want; }
    return null;
  }
  /* the game's hud() answer, without the words that How to play already showed */
  words(spec){
    if (this.textFree || !spec || !spec.words) return spec;
    const t = spec.words.text;
    if (t === this.text) return { ...spec, words: null };
    if (t) this.textFree = true;
    return spec;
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
const easeIn = (x) => Math.pow(clamp(x), 2.2);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x) => { x = clamp(x); const s = 1.70158; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };   /* ease-out with a small overshoot */
const lerp = (a, b, k) => a + (b - a) * k;

/* a canvas of its own for the lettering (lettering() sets its own opacity for the stamp, so it is drawn on a layer that is faded and moved) */
let layer = null;
function layerCanvas(W, H){
  try {
    if (!layer || layer.width !== W || layer.height !== H) layer = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(W, H) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
    return layer && layer.getContext && layer.getContext('2d') ? layer : null;
  } catch { return null; }
}

function nameTag(c, text, x, y, size = 58, maxW = 440){
  c.save(); c.font = `800 ${size}px ${FONT}`;
  const w = c.measureText ? c.measureText(text).width : 0; if (w > maxW && w > 0) size = Math.max(26, Math.floor(size * maxW / w));
  c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, x, y);
  c.fillStyle = pal('earth.snow'); c.fillText(text, x, y);
  c.restore();
}
/* the game's name in the title style (the home hero's: bold, white; here with the ink edge the name tags have, so it reads over any world) */
function gameName(c, text, x, y, size){
  c.save(); c.translate(x, y); c.font = `900 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const w = c.measureText ? c.measureText(text).width : 0; if (w > 1500 && w > 0){ size = size * 1500 / w; c.font = `900 ${Math.round(size)}px ${FONT}`; }
  c.shadowColor = palAlpha('shade.ink', 0.4); c.shadowBlur = size * 0.14; c.shadowOffsetY = size * 0.06;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
  c.restore();
}
/* the app's own hint bubble (hud.js sayBubble), drawn at a size and place of our choosing */
function hint(c, W, H, text, icon, x, y, scale, alpha){
  if (alpha <= 0 || !text) return;
  const keep = [hud.introText, hud.introDone, hud.spoken, hud.quiet];
  hud.introText = text; hud.introDone = true; hud.spoken = true; hud.quiet = false;       /* (it is not the round's first words arriving: no arrival move, no speech) */
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(scale, scale); c.translate(-x, -y);
  try { sayBubble(c, W, H, { icon: icon || '', text, t: 5, x: x / W, y: y / H, until: Infinity, row: 1 }); } finally { c.restore(); [hud.introText, hud.introDone, hud.spoken, hud.quiet] = keep; }
}

/* the picture's scale and corner for a window (W, H) */
const frameOf = (W, H) => { const k = Math.min(W / DESIGN_W, H / DESIGN_H); return { k, ox: (W - DESIGN_W * k) / 2, oy: (H - DESIGN_H * k) / 2 }; };

/* where the avatars stand: a row along the bottom, centred; n of them */
export function rowXs(n){
  const sp = Math.min(SIZE.spacing, SIZE.maxRow / Math.max(1, n));
  return Array.from({ length: n }, (_, i) => DESIGN_W / 2 + (i - (n - 1) / 2) * sp);
}

/* one avatar: copying the child through the camera (arms bigger), or standing calmly with a bob and a blink when the camera does not have them */
function avatar(c, kid, x, base, S, t){
  if (kid.lm){
    const mapped = standLandmarks(kid.lm, DESIGN_W, DESIGN_H, x, base, S);
    if (mapped){ try { figure(c, armsBigger(mapped), DESIGN_W, DESIGN_H, kid.look, t, { lift: 0 }); return; } catch { /* (a drawing problem never stops the start: stand calmly instead) */ } }
  }
  const bob = Math.abs(Math.sin(t * Math.PI * 1.5)) * S * 0.012;
  try { body(c, x, base - bob, S, kid.look, t, 'stand', { face: { blink: blinkAt(t), look: null, talk: null }, still: false }); } catch { /* (nothing to draw) */ }
}

/* ---------- the drawing ---------- */
/* The WORLD, blurred and veiled (what the shell draws instead of the game while the veil is up). env.backdrop: an image or canvas of the live game, or null; env.sway: a small slow drift
   for a world that does not move by itself. The floor shade under the avatars comes with it. */
export function drawStartWorld(c, W, H, run, env = {}){
  const t = run.t, ve = run.veil, k = frameOf(W, H);
  if (env.backdrop){
    const bl = START.blurPx * (W / DESIGN_W) * ve, sw = env.sway || 0;
    c.save();
    if ('filter' in c && bl > 0.1) c.filter = `blur(${bl.toFixed(2)}px)`;
    c.translate(W / 2 + Math.sin(t * 0.5) * W * 0.004 * sw, H / 2 + Math.cos(t * 0.4) * H * 0.004 * sw);
    const z = 1 + 0.06 * ve + 0.01 * sw * (0.5 + 0.5 * Math.sin(t * 0.3));
    c.scale(z, z); c.drawImage(env.backdrop, -W / 2, -H / 2, W, H); c.restore();
  } else { c.fillStyle = pal('night.shade'); c.fillRect(0, 0, W, H); }
  c.fillStyle = palAlpha('shade.paper', 0.16 * ve); c.fillRect(0, 0, W, H);
  c.fillStyle = palAlpha('shade.ink', 0.34 * ve); c.fillRect(0, 0, W, H);
  /* the floor under the avatars (the results stage's), while they are there */
  if (run.how && env.kids && env.kids.length && run.away < 1){
    const rise = easeInOut((t - 0.6) / 0.6), a = rise * (1 - run.away), fy = 760 * k.k + k.oy;
    const g = c.createLinearGradient(0, fy, 0, H); g.addColorStop(0, palAlpha('shade.ink', 0)); g.addColorStop(0.3, palAlpha('shade.ink', 0.4 * a)); g.addColorStop(1, palAlpha('shade.ink', 0.62 * a));
    c.fillStyle = g; c.fillRect(0, fy, W, H - fy);
  }
}

/* What goes OVER the world and the HUD: the name, the move card, the line, the avatars, and Ready... Set... GO!. env: { name, how: { move, text, icon }, kids: [{ seat, name, look, lm }] } */
export function drawStartOver(c, W, H, run, env = {}){
  const { k, ox, oy } = frameOf(W, H), t = run.t, T = run.times, hw = env.how || run.hw || {};
  c.save(); c.translate(ox, oy); c.scale(k, k);
  const away = run.away;
  if (run.how && away < 1){
    /* where the name, the card and the line are: big in the middle for How to play, smaller and higher once Ready... begins (the words need the middle) */
    const dk = T.own ? 0 : easeInOut((t - T.ready) / START.dock);
    const nameY = lerp(SIZE.nameY[0], SIZE.nameY[1], dk), nameS = lerp(SIZE.nameS[0], SIZE.nameS[1], dk);
    const K = lerp(SIZE.cardK[0], SIZE.cardK[1], dk), cardY = lerp(SIZE.cardY[0], SIZE.cardY[1], dk);
    const lineY = lerp(SIZE.lineY[0], SIZE.lineY[1], dk), lineS = lerp(SIZE.lineS[0], SIZE.lineS[1], dk);
    /* they fly off on GO: up and out, speeding up, a little turn on the card. The words fade first, so GO!'s overshoot never lands on them. */
    const fly = away, al = 1 - clamp((away - 0.35) / 0.65), lineAl = 1 - clamp((t - T.go) / 0.12);
    const nk = clamp((t - 0.25) / 0.5), ck = clamp((t - 0.55) / 0.55), lk = clamp((t - 1.05) / 0.35);

    c.save(); c.globalAlpha = Math.min(1, nk * 3) * al;
    c.translate(0, -fly * 520 + (1 - back(nk)) * -90);
    gameName(c, env.name || '', DESIGN_W / 2, nameY, nameS * (0.8 + 0.2 * back(nk)));
    c.restore();

    if (hw.move){
      c.save(); c.globalAlpha = Math.min(1, ck * 3) * al;
      const cs = 0.55 + 0.45 * back(ck), cdy = (1 - easeOut(ck)) * 70;
      c.translate(DESIGN_W / 2 - fly * 340, cardY + cdy - fly * 640); c.rotate(-fly * 0.5); c.scale(cs, cs);
      drawCard(c, hw.move, K, 0, 0, Math.max(0, t - 0.55));
      c.restore();
    }
    if (hw.text){
      c.save(); c.translate(0, -fly * 420);
      hint(c, DESIGN_W, DESIGN_H, hw.text, hw.icon, DESIGN_W / 2, lineY, lineS * (0.88 + 0.12 * back(lk)), lk * lineAl);
      c.restore();
    }

    /* the children along the bottom, copying them live */
    const kids = env.kids || [], xs = rowXs(kids.length);
    kids.forEach((kid, i) => {
      const at = run.arrived.has(kid.seat) ? run.arrived.get(kid.seat) : START.riseAt + i * START.riseStep;
      const rk = clamp((t - at) / START.rise), rise = (1 - easeOut(rk)) * 260 + fly * 420;
      const tt = t + i * 0.37;
      c.save(); c.globalAlpha = Math.min(1, rk * 2.5) * al;
      avatar(c, kid, xs[i], SIZE.base + rise, SIZE.avatar, tt);
      nameTag(c, kid.name, xs[i], SIZE.tagY + rise);
      c.restore();
    });
  }

  /* Ready... Set... GO!, each stamping in over the one before, in the lettering of "Finished!" (GO! the biggest). Each word is gone, in its last tenth of a second, before the next
     stamps in: they never overlap. */
  if (!T.own){
    const LY = run.how ? SIZE.lettersHow : SIZE.lettersAgain;
    const lay = layerCanvas(DESIGN_W, DESIGN_H);
    const say = (text, t0, sk, a, dy = 0) => {
      if (a <= 0) return;
      if (lay){
        const l = lay.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, DESIGN_W, DESIGN_H);
        lettering(l, DESIGN_W, DESIGN_H, t - t0, text, LY, sk);
        c.save(); c.globalAlpha *= a; c.drawImage(lay, 0, dy); c.restore();
      } else { c.save(); c.globalAlpha *= a; c.translate(0, dy); lettering(c, DESIGN_W, DESIGN_H, t - t0, text, LY, sk); c.restore(); }
    };
    if (t >= T.ready && t < T.set) say('Ready…', T.ready, START.stamp.ready, clamp((T.set - t) / 0.1));
    if (t >= T.set && t < T.go) say('Set…', T.set, START.stamp.set, clamp((T.go - t) / 0.1));
    if (t >= T.go){
      const lift = clamp((t - T.go - START.goShown) / START.goLift);
      say('GO!', T.go, START.stamp.go, 1 - easeOut(lift), -lift * 70);
    }
  }
  c.restore();
}

/* The live game, drawn small into a picture of its own each frame (the blur is soft, so half size costs nothing you can see): the world behind How to play and Ready... Set... GO!.
   draw(c, W, H) paints the game; returns the picture (a canvas), or null when one cannot be made. */
export function backdropPainter(){
  let off = null, offC = null;
  return (W, H, draw) => {
    try {
      const w = Math.max(2, Math.round(W / 2)), h = Math.max(2, Math.round(H / 2));
      if (!off || off.width !== w || off.height !== h){ off = typeof document !== 'undefined' ? document.createElement('canvas') : null; if (!off) return null; off.width = w; off.height = h; offC = off.getContext('2d'); }
      if (!offC) return null;
      offC.setTransform(w / W, 0, 0, h / H, 0, 0); offC.clearRect(0, 0, W, H);
      draw(offC, W, H);
      return off;
    } catch { return null; }
  };
}
