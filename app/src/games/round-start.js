/* The standard START of every round (decision 0091), the mirror of the ending (0087, 0088); its How to play is "Cubo shows you" (0095); its background is the Orlis backdrop (0117).

   First round of a game:  How to play (about 5 s, timed, it never waits for anyone)  ->  Ready... Set... GO!  ->  play.
   Play again:             Ready... Set... GO! on the Orlis backdrop (about 2.5 s)  ->  play.
   Every round starts on the same plain branded screen, the Orlis backdrop (ui/backdrop.js), never on a picture of the game: the owner (2026-12-07) found Ready... Set... GO! over the blurred
   game "flipped" to a game that looked different. On GO the backdrop fades gently into the live game (0.7 s, 0118).
   A game with its own countdown (Rocket Race, 0085: `ownStart: true`): How to play, and then ITS countdown is the GO (no Ready, Set, GO!).

   How to play (0095, layout C of the owner-approved mock-up docs/launch/calm-mock/): the background is the Orlis backdrop, the very screen that faded in and waited as the loading screen
   (0117; it was the game's softened cover). On it, nothing else but: Cubo, large in the middle, performing the
   game's first move in a loop (the move card's own drawings: the same `cuboFigure`), the game's hint as one plain line under him (no bubble), and along the bottom each child who is there,
   small, as an avatar copying them through the camera (the arms read bigger than the child's own: ARM_GAIN; no names). No game name (the cover had it), no move card, no HUD. A game with no
   move has Cubo waving. How to play fades away before Ready... (0096). On GO the backdrop fades into the live game.
   Ready... Set... GO! stamp in with the lettering of "Finished!", three rising beeps and a bright horn on GO. THE GAME'S CLOCK, ITS SONG AND ITS MUSIC START on GO: until then the shell does not
   step the game at all, so nobody can score.

   Everything that decides something is pure and testable without a screen: timesFor (the timeline), StartRun (the clock and its sounds), howOf (what How to play shows), Opening (the first
   hint is not shown again over the opening of play; the first move card is, 0109), armsBigger, and drawStart*, which paint one frame as a pure function of the run's time. All sizes are in a
   1920 x 1080 picture, scaled to the window. */
import { color as pal, alpha as palAlpha } from './assets/palette.js';
import { body, blinkAt, figure, cuboFigure } from '../ui/avatar-art.js';
import { POSES } from './figure.js';
import { lettering, standLandmarks, FONT, DESIGN_W, DESIGN_H } from './results-stage.js';

/* ---------- the named numbers (seconds unless said) ---------- */
export const START = {
  gap: 0.7,                  /* Ready... and Set... each hold this long; GO! is on its own timing */
  howReady: 5.4,             /* how long How to play lasts: Ready... begins this long after the world appears (the name drops in at 0.25 s, so about 5 s of it) */
  howFadeIn: 0.55,           /* the world blurs in over this long (a round with no cover: out of the dark) */
  coverSoft: 0.8,            /* the cover softens over this long (0095: the blur and veil come in over its picture; its title fades inside the blur) */
  coverOut: 0.7,             /* on GO the Orlis backdrop fades into the live game this slowly, on a gentle curve (0118: the 0.3 s page fade of 0117 felt abrupt here) */
  againReady: 0.35,          /* play again: Ready... begins this long after the world appears (the world blurs in over the same time) */
  goShown: 0.5,              /* GO! stays this long, then lifts away (0.85 s until the playtest, 2026-12-16: a faded GO! hung over the first second of play) */
  goLift: 0.25,              /* ...over this long */
  clear: 0.4,                /* the blur and veil clear this fast on GO */
  away: 0.5,                 /* the name, card, line and avatars fly away this fast */
  dock: 0.5,                 /* (no longer used for docking: 0096 clears How to play before Ready...) */
  howOut: 0.35,              /* How to play (Cubo, the line, the avatars) fades away completely this long before Ready... stamps in, so only Ready Set GO! is on screen (owner, 2026-12-03, 0096) */
  blurPx: 11,                /* the same blur as the results stage's */
  riseAt: 0.7,               /* the avatars begin to rise this long after the world appears (the first; each next one a little later) */
  riseStep: 0.12, rise: 0.6,
  stamp: { ready: 0.92, set: 1.0, go: 1.32 },   /* the lettering's size next to "Finished!" */
};
export const SIZE = {        /* the 1920 x 1080 picture */
  cuboH: [560, 250], cuboBase: [745, 338],       /* Cubo: his height and his feet's line [How to play, docked] */
  lineY: [822, 424], lineS: [58, 44],            /* the hint line's middle and size [How to play, docked] (docked a little higher than the lettering's top, so GO!'s overshoot never touches it) */
  lettersHow: 592, lettersAgain: 540,            /* where Ready... Set... GO! stamp in (the middle of the picture when there is no How to play above it) */
  avatar: 170, base: 1040, spacing: 330, maxRow: 1620,
};
/* The copied arms read bigger than the child's own (owner: the mock's reach was too subtle from a sofa): each arm's direction, measured from straight down,
   is multiplied by this (so a raised arm goes higher and an arm held out sideways comes up; straight down stays down), and the avatar is a little bigger than the mock's. */
export const ARM_GAIN = 1.7;

/* ---------- the timeline ---------- */
/* The moments of a start, in seconds since the world appeared. how: a How to play comes first. own: the game has its own countdown, so its GO is the end of How to play
   (or at once, with no How to play). cover: the background is the launch cover, which softens a little slower. Every other moment is derived, so a test can name them. */
export function timesFor({ how = true, own = false, cover = false } = {}){
  const fadeIn = how ? (cover ? START.coverSoft : START.howFadeIn) : own ? 0 : START.againReady;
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
  const out = { move, text, icon: h && typeof h.icon === 'string' ? h.icon : (() => { try { const s = inst.hud && inst.hud(); return s && s.words && s.words.icon || ''; } catch { return ''; } })() };
  /* a game can ask for the move without its leaves (Big Swing's sweep is a bat swing: howTo().leaves === false) */
  if (h && h.leaves === false) out.leaves = false;
  return out;
}

/* ---------- the clock of a start, and its sounds ---------- */
/* sound: { whoosh, readyBeep(n 1..3), goHorn }: sfx has them all; a test passes a recorder. */
export class StartRun {
  constructor({ how = true, own = false, sound = null, cover = null } = {}){
    this.how = how; this.own = own; this.sound = sound || {};
    this.cover = cover || null;                                        /* (0095: the launch cover, taken over from ui/launch.js: its canvases, its soft copy, its drift) */
    this.times = timesFor({ how, own, cover: !!cover });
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
  /* how far the cover has softened (0..1, only ever up: the title is gone with it) */
  get into(){ const T = this.times; return T.fadeIn > 0 ? easeOut(this.t / T.fadeIn) : 0; }
  /* the cover's own opacity over the live game: 1 until GO, then it crosses into the game */
  get coverAlpha(){ return this.t < this.times.go ? 1 : 1 - smooth((this.t - this.times.go) / START.coverOut); }
  /* How to play's own opacity: 1, then 0 just before Ready... (0096: Ready Set GO! stand alone). A game with its own countdown (Rocket Race) keeps them up to its GO. */
  get howAlpha(){ const T = this.times; return T.own ? 1 : 1 - clamp((this.t - T.ready) / START.howOut + 1); }
  /* 0 before GO, 1 when Cubo, the line and the avatars have gone */
  get away(){ return this.t < this.times.go ? 0 : easeIn((this.t - this.times.go) / START.away); }
  /* the HUD (clock, faces) comes in as the world clears */
  get hudAlpha(){ return this.t < this.times.go ? 0 : easeOut((this.t - this.times.go) / START.clear); }
}

/* ---------- the first words are not shown again over the opening of play ---------- */
/* How to play showed the game's first words (`how`). In the opening of play the shell does not draw them again while they are still those words; as soon as the game says DIFFERENT words
   they are free. The first MOVE CARD is NOT held back (0109): the game's first card slides in after GO as any later card does, even though How to play just showed the same move. */
export class Opening {
  constructor(how){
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
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };     /* (a gentle in and out: no steep middle) */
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

/* one plain line of words: white, with the ink edge the name tags have (so it reads over any picture), no bubble, no icon */
function plainLine(c, text, x, y, size, maxW = 1500){
  c.save(); c.font = `800 ${size}px ${FONT}`;
  const w = c.measureText ? c.measureText(text).width : 0; if (w > maxW && w > 0) size = Math.floor(size * maxW / w);
  c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.04;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, x, y);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, x, y);
  c.restore();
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

/* ---------- the picture behind the start: the Orlis backdrop (0117; it was the launch cover, 0095) ----------
   run.cover.backdrop: the plain backdrop (no soft copy, no title): drawn as it is, fading into the live game on GO. The layers below are kept for a cover-like picture. */
/* ---------- the cover (0095) ---------- */
/* The launch cover, softening into How to play's background and crossing into the game on GO. run.cover: { art, cover, soft, w, h, scale, rate } from ui/launch.js takeCover(): the canvases
   (1920 wide, the screen's own shape), the soft copy (the art blurred 11 px, made once before the camera started: no per-frame blur), and the drift where it had got to.
   Three layers, all with the slow drift (it carries on from where the page's CSS drift was, so nothing jumps): the soft copy always (the base); the sharp art over it, fading out as the
   soften comes in and back in as it clears on GO (so the title stays gone); and the sharp cover with its title over that, fading out with the soften only. Drawn as one picture over the
   whole canvas. What is under it (the live game, from GO) shows as the whole cover's opacity falls (run.coverAlpha). */
export function drawCover(c, W, H, run){
  const cv = run.cover; if (!cv) return;
  const a = run.coverAlpha; if (a <= 0) return;
  const ve = run.veil, into = run.into;
  const z = Math.min(1.08, (cv.scale || 1) + (cv.rate || 0) * run.t);
  c.save(); c.globalAlpha = a;
  c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
  if (cv.soft){ c.drawImage(cv.soft, 0, 0, W, H); }
  const sharp = 1 - easeInOut(ve);                           /* (0 while softened; back to 1 as the blur clears on GO) */
  if (sharp > 0.002 || !cv.soft){ c.globalAlpha = a * (cv.soft ? sharp : 1); c.drawImage(cv.art, 0, 0, W, H); }
  const title = 1 - easeInOut(into);                         /* (the title and the foot shade go inside the blur, and stay gone) */
  if (title > 0.002 && cv.cover){ c.globalAlpha = a * title; c.drawImage(cv.cover, 0, 0, W, H); }
  c.restore();
}

/* ---------- the drawing ---------- */
/* The WORLD, blurred and veiled (what the shell draws instead of the game while the veil is up). env.backdrop: an image or canvas of the live game, or null; env.sway: a small slow drift
   for a world that does not move by itself. The floor shade under the avatars comes with it. */
export function drawStartWorld(c, W, H, run, env = {}){
  const t = run.t, ve = run.veil, k = frameOf(W, H);
  if (run.cover){ drawCover(c, W, H, run); if (run.cover.backdrop) return; }     /* (0117: the Orlis backdrop is plain already: no veil, no floor shade over it) */
  else if (env.backdrop){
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
    const rise = easeInOut((t - 0.6) / 0.6), a = rise * (1 - run.away) * run.howAlpha, fy = 800 * k.k + k.oy;
    const g = c.createLinearGradient(0, fy, 0, H); g.addColorStop(0, palAlpha('shade.ink', 0)); g.addColorStop(0.3, palAlpha('shade.ink', 0.26 * a)); g.addColorStop(1, palAlpha('shade.ink', 0.46 * a));
    c.fillStyle = g; c.fillRect(0, fy, W, H - fy);
  }
}

/* What goes OVER the world and the HUD: Cubo doing the move, the line, the avatars, and Ready... Set... GO!. env: { how: { move, text, icon }, kids: [{ seat, name, look, lm }], calm }
   (calm: Calmer motion, 0095: Cubo stands in the move's last drawing instead of doing it) */
export function drawStartOver(c, W, H, run, env = {}){
  const { k, ox, oy } = frameOf(W, H), t = run.t, T = run.times, hw = env.how || run.hw || {};
  c.save(); c.translate(ox, oy); c.scale(k, k);
  const away = run.away;
  if (run.how && away < 1 && run.howAlpha > 0){
    /* where Cubo and the line are: big in the middle for How to play (0096: they no longer dock up for Ready...; they fade away before it) */
    const dk = 0, ha = run.howAlpha;
    const cuboH = lerp(SIZE.cuboH[0], SIZE.cuboH[1], dk), cuboY = lerp(SIZE.cuboBase[0], SIZE.cuboBase[1], dk);
    const lineY = lerp(SIZE.lineY[0], SIZE.lineY[1], dk), lineS = lerp(SIZE.lineS[0], SIZE.lineS[1], dk);
    /* they fly off on GO: up and out, speeding up. The words fade first, so GO!'s overshoot never lands on them. */
    const fly = away, al = (1 - clamp((away - 0.35) / 0.65)) * ha, lineAl = (1 - clamp((t - T.go) / 0.12)) * ha;
    const ck = clamp((t - 0.4) / 0.6), lk = clamp((t - 1.0) / 0.35);

    /* Cubo, doing the game's first move in a loop (the move card's own drawings, at the card's own beat); a game with no move: he waves */
    c.save(); c.globalAlpha = Math.min(1, ck * 3) * al;
    const cs = 0.7 + 0.3 * back(ck);
    c.translate(DESIGN_W / 2, cuboY - fly * 560); c.scale(cs, cs);
    try { cuboFigure(c, 0, 0, cuboH, hw.move || 'wave', env.calm ? 0.6 : Math.max(0, t - 0.4), null, { arrows: true, leaves: hw.leaves !== false }); } catch { /* (a drawing problem never stops the start) */ }
    c.restore();
    /* the hint, one plain line */
    if (hw.text){
      c.save(); c.globalAlpha = lk * lineAl; c.translate(0, -fly * 420);
      plainLine(c, hw.text, DESIGN_W / 2, lineY, lineS * (0.9 + 0.1 * back(lk)));
      c.restore();
    }

    /* the children along the bottom, copying them live, small (no names) */
    const kids = env.kids || [], xs = rowXs(kids.length);
    kids.forEach((kid, i) => {
      const at = run.arrived.has(kid.seat) ? run.arrived.get(kid.seat) : START.riseAt + i * START.riseStep;
      const rk = clamp((t - at) / START.rise), rise = (1 - easeOut(rk)) * 260 + fly * 420;
      const tt = t + i * 0.37;
      c.save(); c.globalAlpha = Math.min(1, rk * 2.5) * al;
      avatar(c, kid, xs[i], SIZE.base + rise, SIZE.avatar, tt);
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
