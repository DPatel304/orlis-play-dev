/* Sky Painter: the sky is covered over, and your hands are brushes. Scrub it away with both hands to uncover the picture that is hiding underneath - a whale,
   a rocket, an owl, a train - and it comes alive. As many pictures as your team can uncover in a short round (90 s, 0079): a new picture rolls in the moment
   one is done. The Game Brief is docs/games/sky-painter.md; the look stills are docs/sky-painter/mock/ (the mock-up) and docs/sky-painter/game/ (the game).

   SCRUBBING. Any hand movement over the cover wears it away - big strokes, circles, even jiggling: how much is how far the hand travels over a spot (a
   hand resting on a spot does next to nothing). TWO HANDS are stronger: where two hands scrub near each other (both within PAIR_R of the same spot; they
   need not touch, and they may be two players') each wears 1.5 times as fast, so the spot wears about three times faster than one hand alone. TOUGH PATCHES:
   a few on every picture (an ice lump, a heap of sand, a glob of foam, by cover) that are TOUGH_THICK times as thick and give way TOUGH_PAIR/1.5 times
   as fast to two hands; when one breaks it cracks and bursts into chunks and the bit of cover under it falls away.

   THE COVERS (sky-covers.js): clouds, a frosty window, deep snow, car-wash foam, beach sand; a different one for each picture, in turn, never the same one
   twice in a row. Each has three layers; each layer looks and sounds different as it goes. THE PICTURES (sky-pictures.js): twenty, in a shuffled order with no
   repeats in a round; each has its own little coming-alive animation and sound. Nothing says what a picture is (no outline, no hint) until it is uncovered...
   except "What is it?": when a picture is about half uncovered a big bubble pops up for a few seconds while everyone keeps scrubbing (nothing pauses).

   ONE TEAM NUMBER (owner, 2026-12-02): pictures uncovered, in the shell's badge. No per-player numbers on screen; what each hand wore away is kept inside
   (`score`, `mine`) for the tests and never shown. Nothing ever takes a point away. First person: the players are their hands, and every hand is a brush.

   THE WORK IS FITTED TO THE PEOPLE. How many passes it takes to get through a cover scales with the number of players (one child alone and a family of four
   each uncover about 3-4 pictures playing normally; a hard-working team 5 or more: tuned with the playtest rig, docs/sky-painter/game/rig.md), and the PICTURE
   is fitted to the shortest player's reach (it is placed and scaled to sit where they can reach). The COVER goes edge to edge, every layer, and the move card is drawn
   on top of it by the shell (no gap for it); only the paper the players can reach is counted (the cover above the shortest player's reach, `out`, is not needed:
   it thins by itself, see _thin, and clears with the rest when the picture is done).
   A picture that stalls for STALL seconds, after a real start, is helped along - the wearing spreads like watercolour from what's clear.

   THE FINALE (the last FINALE seconds): everything clears in one sweep; a half-finished picture is revealed as a gift (it does not count); then a gallery of
   every picture the team uncovered, with confetti. Stepping out of the camera's view never stops the game (0083: nothing here looks at who is in view
   except to count the people the paper is fitted to).

   How much is worn is kept on a coarse grid (GRID), a wear count for each cell; the layers are drawn on offscreen canvases that are rubbed out cell by
   cell as the counts rise. */
import { color, alpha, tone } from './assets/palette.js';
import { Juice, fxState } from './common.js';
import { tuned } from '../tracking/tuning.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { Avatars } from '../ui/avatars.js';
import { L } from '../tracking/pose-shared.js';
import { hudZones } from './hud.js';
import { createFx } from '../ui/juice.js';
import { COVERS, dice, scrubSound, fanfare, makeBit, burst, stepBit, drawBit } from './sky-covers.js';
import { MomentSlot } from './moments.js';
import { PICS, PIC_IDS, picOf, skyOf, paint, whale, hotAir, butterfly } from './sky-pictures.js';
import { toughPatch, chunkBurst, drawChunks, whatIsIt, gallery, galleryMetrics, doubleGlow } from '../kit2d/sky-painter-fx.js';

/* (the menu's cover and the asset library draw the first three from here) */
export { whale, hotAir, butterfly };

/* the round: 90 s, a short round (0079); the finale is the last FINALE of it */
export const ROUND = 90, FINALE = 8;
/* the brush (screen heights across), how much worn through finishes a picture, and how long a picture plays after it is uncovered before the next
   cover rolls in (ROLL seconds to roll in; a hand can't wear it until it has) */
export const BRUSH = 0.36, DONE = 0.8, ALIVE = 3, ROLL = 0.7;
/* how thick the covers are: every layer's thickness (in the covers' table, in passes of a hand over a spot) times this, times the number of players (PLAYERS)
   and less for more paper. 2026-12-02 (owner: scrubbing a lot harder): 2.5 times what it was (0.85), so a picture takes about 2.5 times the scrubbing; the stall help
   (SPREAD) is scaled with it, so a picture nobody can finish is helped along as soon as before. Pictures a round: docs/sky-painter/game/rig.md */
export const THICK = 2.125;
/* ...more for more players (each extra player adds this share of one player's work), less for more paper (the share of the screen that is paper; a child alone has about half) */
export const PLAYERS = 1.8;
const AREA0 = 1.6, AREA1 = 1.2;
/* HOW MUCH OF A PICTURE IS UNCOVERED counts the paper where the picture is in full, and the paper round it (a grown-up alone has the whole sky, a child half of it) only AROUND
   as much: the picture is what has to come clear, so a taller player does not have twice the work. */
/* TWO HANDS: a hand with another hand scrubbing within PAIR_R (screen heights) of it wears PAIR times as fast (both hands: about 3 times one hand alone). A hand counts as
   scrubbing for this when it moved at least PAIR_MIN (screen heights) this frame (camera noise on a resting hand is not scrubbing). */
export const AROUND = 0.12, MARGIN = 1.15;
export const PAIR = 1.5, PAIR_R = 0.15, PAIR_MIN = 0.006;
/* TOUGH PATCHES: a few per picture, TOUGH_THICK times the thickness of the cover (in passes), and TOUGH_PAIR per hand when two hands are on one (5 in all: 3 times
   faster again than the plain pairing). r: their radius (screen heights). */
export const PATCHES = [3, 4], TOUGH_THICK = 3, TOUGH_PAIR = 2.5, PATCH_R = [0.075, 0.1];
/* "What is it?": when this share of the paper is clear (half of DONE, about) the bubble pops up for GUESS_SECS */
/* how far the unreachable top of the cover thins by itself (the share of its top layer) as the picture is uncovered */
export const THIN = 0.8;
export const GUESS = 0.4, GUESS_SECS = 3;
/* if nobody has worn anything through anywhere new for STALL seconds (a layer worn through, FRESH of them, is what counts), the wearing spreads from
   what's clear by itself, like watercolour, but slowly (SPREAD passes a second) - so a child alone, or one who stays in one spot, still sees the
   picture through, after a real effort */
export const STALL = 12, FRESH = 3, SPREAD = 1.125;      /* (SPREAD was 0.45 with the covers 2.5 times thinner) */
/* a hand that wore away at least this many cells' worth helped with a picture (kept inside, never shown) */
export const HELPED = 60;
/* the spreading only helps once a picture has really been started: this share of the paper is clear (a resting hand does nothing like it) */
export const STARTED = 0.2;
/* the picture's placement is fitted again if a player's reach turns out very different, but only in a picture's first REFIT seconds */
export const REFIT = 8;
/* how high a player reaches, as a number of torsos (shoulder to hip) above the shoulders: about an arm */
export const ARM = 1.0;
/* a hand's strokes count for no more than this many screen heights a frame (3.6 a second: a brisk scrub) */
const FAST = 0.12;
export const GRID = [48, 27];
export const PICTURES = PIC_IDS;
export const COVER_IDS = COVERS.map(c => c.id);
export const LAYERS = 3;
/* the kind of tough patch each cover has: an ice lump, a heap of sand, a glob of foam (a dense cloud is a puff of foam) */
export const PATCH_KIND = { clouds: 'foam', frost: 'ice', snow: 'ice', foam: 'foam', sand: 'sand' };
/* how many bits fly at most (fewer when the person wants less motion) */
const BITS = 110, BITS_CALM = 24;
const PAPER = color('shade.paper');
/* the finale's times (seconds after it starts): the sweep, the gift coming alive, the gallery */
export const SWEEP = 1.3, GIFT = 3.6, GALLERY_NO_GIFT = 2.0;

export default {
  id: 'sky-painter', unit: 'pictures', done: ['pictures', 'uncovered'], name: 'Sky Painter', stars: 1, accent: color('sky.high', 'shade'), secs: ROUND,
  moves: ['scrub'],
  create(n){ return new SkyPainter(n); },
  /* the pacing checker's timeline of this round (src/games/pacing.js; `node tools/pacing-check.mjs sky-painter`) */
  timeline(){ return timeline(); }
};

/* ----------------------------------------------------------------------------------------------------------------------------------------
   THE PACING TIMELINE (0070, 0079). Sky Painter has no fixed schedule of pictures (a picture comes in the moment the last is uncovered), so the checker is
   given the NOMINAL round: a team that does ~4 pictures at ~20 s each. Scrubbing is the main move and is asked all the time; an "ask" every 4 s is the next
   thing to scrub (each picture has 3-4 tough patches, and the last push to finish), cued 2 s ahead (a patch shows its crack line; the covers wear thin). A
   surprise lands about every 10 s: "What is it?" half way through each picture (10, 31, 52, 72 s), a reveal as each picture comes alive (21, 42, 62 s); the
   celebration is the finale from 82 s (the sweep, the gift, the gallery; nobody has to scrub in it). The zones are three stretches of 25 s and the finale zone (the last 15 s: the
   last picture's push, then the celebration). Nothing in the checker had to be bent for an open-ended game: the nominal round is a normal one.
   ---------------------------------------------------------------------------------------------------------------------------------------- */
export const SCHEDULE = [
  { at: 10, kind: 'what-is-it' }, { at: 21, kind: 'reveal' }, { at: 31, kind: 'what-is-it' }, { at: 42, kind: 'reveal' },
  { at: 52, kind: 'what-is-it' }, { at: 62, kind: 'reveal' }, { at: 72, kind: 'what-is-it' }
];
export const ZONES = [
  { id: 'first-pictures', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'tough-patches', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'full-speed', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'sweep-and-gallery', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export function timeline(){
  const moments = [], cues = [];
  for (let t = 4; t <= ROUND - FINALE - 2; t += 4){ moments.push({ t, move: 'scrub', kind: 'action' }); cues.push({ t: t - 2, move: 'scrub' }); }
  for (const e of SCHEDULE) moments.push({ t: e.at, move: e.kind, kind: 'surprise' });
  /* the finale (the sweep, the gift, the gallery) is the celebration: nobody has to scrub in it */
  moments.push({ t: ROUND - FINALE, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'scrub', extra: [] }, cues };
}

const canvas = (w, h) => {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  return cv.getContext ? cv : null;
};
const wantsCalm = () => { try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const easeOut = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);

/* How high up the picture this player can paint (0 is the top of the screen), from their shoulders and torso, or null when there's
   nothing to go on (no camera landmarks: the mouse, a test). This is its own measure on purpose, not games/reach.js (the shared reach band, for placing
   things: arm-based and smoothed): the paper's fit and its tests are tuned to this torso-based top, and switching moves where the paper starts. */
export function reachTop(p){
  if (!p || !p.present || !p.lm) return null;
  const a = p.lm[L.L_SHOULDER], b = p.lm[L.R_SHOULDER], c = p.lm[L.L_HIP], d = p.lm[L.R_HIP];
  if (!a || !b || !c || !d) return null;
  const sh = (a.y + b.y) / 2, torso = (c.y + d.y) / 2 - sh;
  if (!(torso > 0.02)) return null;
  return sh - torso * ARM;
}
/* the paper: never higher than this (a tall person can reach almost to the top; the sun stays up there), never lower than this */
const TOP_MIN = 0.04, TOP_MAX = 0.56, BOTTOM = 0.94;

class SkyPainter {
  constructor(players){
    this.k = tuned('sky-painter');           /* (the owner's tuning sliders, Settings > Tuning: read once a round; the defaults are the numbers this file always had) */
    this.players = players;
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);     /* cells each player wore all the way through (kept inside: never shown) */
    this.t = 0; this.over = false;
    this.span = ROUND;           /* how long the round is (the tests that wear a picture for minutes set it longer, to leave the finale out of it) */
    this.done = 0;               /* pictures uncovered: the team's number */
    this.spreadN = 0;            /* cells the spreading wore through by itself (the help along) */
    this.stars = Array.from({ length: MAX_PLAYERS }, () => 0);   /* the pictures each player helped uncover (kept inside, as the tests use it; never shown) */
    this.reach = {};             /* each player's reach (the top of what they can paint), smoothed */
    this.rnd = Math.random;
    this.which = -1;             /* the picture now (an index into PICTURES) */
    this.picQueue = [];
    this.alive = 0;              /* seconds since it came alive (0: still covered) */
    this.last = {};              /* each hand's last place */
    this.bits = [];              /* the bits flying off the cover */
    this.chunks = [];            /* the chunks bursting off a tough patch that gave way */
    this.glows = {};             /* where two hands scrub together, for the glow */
    this.calm = wantsCalm();     /* reduced motion: fewer bits */
    this.queue = []; this.coverIx = -1; this.pics = 0; this.history = [];
    this.gallery = [];           /* the ids of the pictures uncovered, in order */
    this.fin = null;             /* the finale, once it starts: { t, gift: picture id or null } */
    this._ensureFx(1080);
    this.j = new Juice(); this.moment = new MomentSlot();
    this.avatars = new Avatars();
    this.nextPic();
    this._fresh();
  }

  /* the next picture: all twenty in a shuffled turn, so a round never shows one twice (and never the one just done, across a turn either) */
  nextPic(){
    if (!this.picQueue.length){
      const q = PIC_IDS.map((_, i) => i);
      for (let i = q.length - 1; i > 0; i--){ const j = Math.floor(this.rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
      if (q[0] === this.which){ const j = 1 + Math.floor(this.rnd() * (q.length - 1)); [q[0], q[j]] = [q[j], q[0]]; }
      this.picQueue = q;
    }
    this.which = this.picQueue.shift();
  }

  /* the next cover: all five in a shuffled turn, and never the one just used (not even across two turns) */
  _pickCover(){
    if (!this.queue.length){
      const q = COVERS.map((_, i) => i);
      for (let i = q.length - 1; i > 0; i--){ const j = Math.floor(this.rnd() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
      if (q[0] === this.coverIx){ const j = 1 + Math.floor(this.rnd() * (q.length - 1)); [q[0], q[j]] = [q[j], q[0]]; }
      this.queue = q;
    }
    return this.queue.shift();
  }
  /* (the shots and the tests: this picture again, with this cover) */
  useCover(id){
    const i = COVER_IDS.indexOf(id); if (i < 0) return;
    this.queue = this.queue.filter(x => x !== i); this._fresh(i);
  }

  /* fresh paper under a new cover */
  _fresh(cover = this._pickCover()){
    this.coverIx = cover; this.cover = COVERS[cover]; this.pics++; this.history.push(this.cover.id);
    this.fitArea = 1; this._thicken(1);                /* (cum: the wear at which each layer is gone; made again when the paper is fitted) */
    this.cells = new Uint8Array(GRID[0] * GRID[1]);   /* 1: worn all the way through, or not paper (see _fit) */
    this.ink = new Uint8Array(this.cells.length);     /* 1: worn through by a hand or by the spreading */
    this.out = new Uint8Array(this.cells.length);     /* 1: not paper - already shows the sky; nobody has to wear it */
    this.shield = new Uint8Array(this.cells.length);  /* 1: under a tough patch that still stands (it cannot be worn until the patch breaks) */
    this.wear = new Float64Array(this.cells.length);  /* how much each cell has been scrubbed (passes of a hand), up to cum[2] */
    this.started = [0, 0, 0];                         /* cells where each layer has started to wear (not counting what isn't paper) */
    this.live = this.cells.length;                    /* how many cells of paper there are */
    this.painted = 0;                                 /* how many of them are worn through */
    this.wt = new Float32Array(this.cells.length).fill(1); this.wsum = this.cells.length; this.wpaint = 0;     /* (what each cell counts for: see _fit) */
    this.alive = 0;
    this.last = {};
    this.still = 0; this.handNew = 0; this.mark = 0;   /* seconds since a layer was worn through anywhere new; layers worn through by hands this picture */
    this.mine = Array.from({ length: MAX_PLAYERS }, () => 0);
    this.top = 0; this.fit = null; this.age = 0;
    this.wl = [0, 0, 0]; this.snd = 0; this.snd2 = 0; this.due = {}; this.acts = {}; this.shown = 0;
    this.crossed = 0; this.crunchT = 0.25; this.crossLayer = 0;
    this.patches = [];                                 /* the tough patches (see _patches) */
    this.guess = null; this.guessed = false;           /* the "What is it?" bubble: { t } while it is up */
    this.roll = this.pics > 1 ? 0 : ROLL;              /* the cover rolling in (the first one is there already) */
    this.cvFresh = true;                              /* (the canvases make this picture's covers) */
    this.dirty = new Set(); this.frames = 0;
  }
  /* how much is uncovered (0..1): the share of the paper worn through, the paper where the picture is counting for more (see AROUND) */
  get covered(){ return this.wsum ? this.wpaint / this.wsum : 1; }
  /* the layer a wear count is in (0, 1, 2; 3 when it's all gone) and how far through a layer it is (0..1) */
  layerOf(w){ return w < this.cum[0] ? 0 : w < this.cum[1] ? 1 : w < this.cum[2] ? 2 : 3; }
  prog(w, k){ const lo = k ? this.cum[k - 1] : 0; return Math.max(0, Math.min(1, (w - lo) / (this.cum[k] - lo))); }

  /* How thick the layers are, in passes of a hand over a spot: the cover's own table times THICK, thicker for more players (they share the work,
     but not evenly: more hands are not that many times quicker) and thinner for more paper (a tall player alone has twice the sky to do) */
  _thicken(area){
    let here = 0; for (let i = 0; i < this.players; i++) if (pose.players[i] && pose.players[i].present) here++;
    const k = this.k.thick * (1 + PLAYERS * (Math.max(1, here) - 1)) * (AREA0 - AREA1 * area), th = this.cover.thick.map(v => v * k);
    this.cum = [th[0], th[0] + th[1], th[0] + th[1] + th[2]];
    for (const p of this.patches || []){ if (p.hp >= p.hp0 - 1e-9) p.hp = p.hp0 = this.cum[2] * TOUGH_THICK; }
  }

  /* Fit the paper to who's playing: the picture is placed and scaled to sit where the shortest player can reach (its top is the highest they can reach);
     the cover itself goes edge to edge, every layer (the part above their reach is not counted and nobody has to wear it). Done as the picture starts (and again if a player's reach is found to be quite different in its first
     seconds); after that the paper stays, and a player who arrives later waits for the next one - the spreading covers what they can't. */
  _fit(W, H, dt){
    this.age += dt;
    for (let i = 0; i < this.players; i++){
      const r = reachTop(pose.players[i]);
      if (r == null){ delete this.reach[i]; continue; }
      /* (leaning to paint low, or a hop, is a moment: the reach follows a higher reach quickly and a lower one slowly) */
      const e = this.reach[i];
      this.reach[i] = e == null ? r : e + (r - e) * Math.min(1, dt * (r < e ? 0.8 : 0.15));
    }
    const vals = Object.values(this.reach);
    const want = Math.max(TOP_MIN, Math.min(TOP_MAX, vals.length ? Math.max(...vals) : TOP_MIN));
    const [gx, gy] = GRID, row = Math.round(want * gy), top = row / gy;
    const key = W + 'x' + H, f = this.fit;
    if (f && f.key === key && (this.age > REFIT || Math.abs(row - f.row) < 2 || this.age - f.at < 1)) return;
    /* (the move card draws on top of the cover and leaves no gap in it: only the card's corner is kept clear of tough patches) */
    const card = hudZones(W, H).card, cr = (card.x + card.w) / W + 0.01, ct = card.y / H - 0.01;
    const away = (c) => (((c / gx) | 0) + 0.5) / gy < top;
    let live = 0; for (let c = 0; c < this.out.length; c++) if (!away(c)) live++;
    this._thicken(live / this.out.length);
    const T = this.cum[2], lo = [0, this.cum[0], this.cum[1]];
    this.live = 0; this.painted = 0; this.started = [0, 0, 0];
    for (let c = 0; c < this.out.length; c++){
      const gone = away(c);
      /* (cover nobody can reach stays on the screen, whole: it is not counted, and thins by itself, see _thin) */
      /* (a hand can still wear it, and whatever was worn stays worn) */
      if (this.ink[c]) this.wear[c] = T; else if (!gone && this.wear[c] >= T){ this.ink[c] = 1; }
      this.out[c] = gone ? 1 : 0; this.cells[c] = this.wear[c] >= T ? 1 : 0;
      if (!gone){ this.live++; if (this.ink[c]) this.painted++; for (let j = 0; j < 3; j++) if (this.wear[c] > lo[j]) this.started[j]++; }
    }
    this.top = top;
    /* the picture: as big as the paper allows (never bigger than it always was), centred on the paper's height */
    const pc = picOf(this._pic()), [e0, e1] = pc.extent, mid = (top + BOTTOM) / 2 * H, free = (BOTTOM - top) * H * 0.9;
    const s = Math.min(H / 900, free / (e1 - e0));
    this.fit = { key, row, at: this.age, s, x: W * 0.5, y: mid - s * (e0 + e1) / 2 };
    /* what each cell of paper counts for: all of it where the picture is (its box, with a margin), AROUND as much elsewhere */
    const bx = pc.wide * s * MARGIN / W, by0 = (this.fit.y + e0 * s * MARGIN) / H, by1 = (this.fit.y + e1 * s * MARGIN) / H;
    this.wsum = 0; this.wpaint = 0;
    for (let c = 0; c < this.out.length; c++){
      const x = ((c % gx) + 0.5) / gx, y = (((c / gx) | 0) + 0.5) / gy;
      this.wt[c] = Math.abs(x - 0.5) <= bx && y >= by0 && y <= by1 ? 1 : AROUND;
      if (!this.out[c]){ this.wsum += this.wt[c]; if (this.ink[c]) this.wpaint += this.wt[c]; }
    }
    this._patches(W, H, cr, ct);
    this.refit = true;                /* (the covers are rubbed out again for the new paper, and the picture made again) */
  }

  /* The tough patches: a few on the picture's paper, spread apart, never under the move card, none broken yet (if the paper is fitted again in the
     picture's first seconds they are placed again, unless one has been hit). */
  _patches(W, H, cr, ct){
    if (this.patches.some(p => p.hp < p.hp0 - 1e-9 || p.broke)) return this._shield(W / H);
    const n = this.players >= 3 ? PATCHES[1] : PATCHES[0], top = this.top, fit = this.fit, out = [];
    const kind = PATCH_KIND[this.cover.id] || 'foam', aspect = W / H;
    for (let tries = 0; out.length < n && tries < 80; tries++){
      const r = PATCH_R[0] + this.rnd() * (PATCH_R[1] - PATCH_R[0]);
      const x = 0.5 + (this.rnd() - 0.5) * 0.56, y = fit.y / H + (this.rnd() - 0.5) * 0.46;
      if (y - r < top + 0.02 || y + r > BOTTOM - 0.02 || x - r / aspect < 0.03 || x + r / aspect > 0.97) continue;
      if (x - r / aspect < cr && y + r > ct) continue;
      const min = tries < 40 ? 0.24 : 0.16;
      if (out.some(q => Math.hypot((q.x - x) * aspect, q.y - y) < Math.max(min, q.r + r + 0.04))) continue;
      out.push({ x, y, r, kind, seed: 1 + Math.floor(this.rnd() * 90), hp: 1, hp0: 1, broke: 0, who: -1 });
    }
    out.forEach(p => { p.hp = p.hp0 = this.cum[2] * TOUGH_THICK; });
    this.patches = out; this._shield(aspect);
  }
  /* which cells a standing patch covers */
  _shield(aspect){
    const [gx, gy] = GRID; this.shield.fill(0);
    for (const p of this.patches){
      if (p.broke) continue;
      for (let c = 0; c < this.shield.length; c++){
        const x = ((c % gx) + 0.5) / gx, y = (((c / gx) | 0) + 0.5) / gy;
        if (Math.hypot((x - p.x) * aspect, y - p.y) < p.r * 0.95) this.shield[c] = 1;
      }
    }
  }

  step(dt, W, H){
    this.t += dt; this._ensureFx(H);
    this.j.step(dt); this.moment.step(dt);
    if (this.t >= this.span) this.over = true;
    const aspect = W / H;
    this._fit(W, H, dt);
    this.wl[0] = this.wl[1] = this.wl[2] = 0;
    if (!this.fin && this.t >= this.span - FINALE) this._startFinale();

    if (this.fin){
      this._finale(dt, W, H);
    } else if (this.alive){
      this.alive += dt;
      if (this.alive > ALIVE){ this.nextPic(); this._fresh(); sfx.whoosh?.(); }
    } else {
      this.roll += dt;
      if (this.roll >= ROLL) this._scrub(dt, aspect);
      else { this.last = {}; this.acts = {}; }
      this._flurry(dt);
      /* nobody wearing through anywhere new for a while: the wearing spreads from what's clear, so the picture always finishes */
      if (this.handNew - this.mark >= FRESH){ this.still = 0; this.mark = this.handNew; } else this.still += dt;
      if (this.still > STALL && this.covered >= STARTED) this._spread(dt);
      this._thin();
      /* about half uncovered: "What is it?" */
      if (!this.guessed && this.covered >= GUESS){ this.guessed = true; this.guess = { t: 0 }; sfx.pop?.(0.6, 0); sfx.rise?.(0.5); }
      if (this.covered >= DONE) this._uncovered(W, H);
    }
    if (this.guess){ this.guess.t += dt; if (this.guess.t > GUESS_SECS || this.alive) this.guess = null; }
    for (const p of this.patches) if (p.broke) p.broke += dt;
    this.patches = this.patches.filter(p => !p.broke || p.broke < 0.8);
    for (const b of this.bits) stepBit(b, dt);
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const b of this.chunks){ b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.rot += b.vr * dt; b.a -= dt * 1.1; }
    this.chunks = this.chunks.filter(b => b.a > 0);
    for (const k of Object.keys(this.glows)){ this.glows[k].life -= dt; if (this.glows[k].life <= 0) delete this.glows[k]; }
    this.fx.step(dt);
    this.avatars.step(dt, this.players);
  }

  _pic(){ return PIC_IDS[this.which]; }
  /* the sparkles, confetti and "+1"s are sized from the screen's height: made again if it changes */
  _ensureFx(H){
    const sc = Math.max(0.3, H / 1080);
    if (this.fxScale === sc) return;
    this.fxScale = sc; this.fx = createFx({ scale: sc, seed: 11, reduced: this.calm });
  }

  /* every hand wears away a stroke from where it was to where it is; where two hands scrub near each other each wears PAIR times as fast */
  _scrub(dt, aspect){
    const strokes = [];
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present){ delete this.last[i + 'l']; delete this.last[i + 'r']; continue; }
      const hands = pose.mouse.active ? [['r', p.hands.right]] : [['l', p.hands.left], ['r', p.hands.right]];
      for (const [k, h] of hands){
        if (!h || h.x < -0.1 || h.x > 1.1){ delete this.last[i + k]; continue; }
        const key = i + k, from = this.last[key] || { x: h.x, y: h.y };
        strokes.push({ who: i, key, x0: from.x, y0: from.y, x1: h.x, y1: h.y, len: Math.hypot((h.x - from.x) * aspect, h.y - from.y), mult: 1, l: [0, 0, 0] });
        this.last[key] = { x: h.x, y: h.y };
      }
    }
    /* two hands: a hand that has another scrubbing within PAIR_R of it */
    const going = strokes.filter(s => s.len >= PAIR_MIN && s.len < 1.2);
    for (const s of going){
      const mate = going.find(o => o !== s && Math.hypot((o.x1 - s.x1) * aspect, o.y1 - s.y1) <= PAIR_R);
      if (mate){
        s.mult = PAIR; s.mate = mate;
        const gk = s.key < mate.key ? s.key + mate.key : mate.key + s.key;
        this.glows[gk] = { x: (s.x1 + mate.x1) / 2, y: (s.y1 + mate.y1) / 2, life: 0.25 };
      }
    }
    for (const s of strokes){ this._stroke(s, aspect); }
    this.acts = {}; for (const s of strokes) if (s.act) this.acts[s.key] = s.act;
    /* the sound of scrubbing: brighter the faster the hands go */
    const fast = strokes.reduce((m, s) => Math.max(m, s.len / dt), 0);
    this.snd -= dt;
    if (fast > 0.2 && this.snd <= 0){ sfx.scrub?.(Math.min(1, fast / 2.4)); this.snd = 0.1 + this.rnd() * 0.05; }
  }

  /* the sound and the bits of scrubbing, for what the hands wore away this frame (a layer's own sound, a few bits at a time under each hand) */
  _flurry(dt){
    const wl = this.wl, total = wl[0] + wl[1] + wl[2];
    this.snd2 -= dt; this.crunchT -= dt;
    /* a crunch and a sparkle as layers give way (a few cells at once) */
    if (this.crunchT <= 0){ if (this.crossed >= 3) sfx.layerGone?.(this.crossLayer); this.crossed = 0; this.crunchT = 0.25; }
    if (total < 0.3) return;
    const layer = wl[0] >= wl[1] && wl[0] >= wl[2] ? 0 : wl[1] >= wl[2] ? 1 : 2;
    if (this.snd2 <= 0) this.snd2 = scrubSound(sfx, this.cover, layer, this.rnd) * 1.4;
    const cap = this.calm ? BITS_CALM : BITS;
    for (const [key, a] of Object.entries(this.acts)){
      const w = a.l[0] + a.l[1] + a.l[2];
      if (!(w > 0)) continue;
      const ly = a.l[0] >= a.l[1] && a.l[0] >= a.l[2] ? 0 : a.l[1] >= a.l[2] ? 1 : 2;
      this.due[key] = (this.due[key] || 0) + w * (this.calm ? 0.05 : 0.2);
      for (let n = 0; this.due[key] >= 1 && n < (this.calm ? 1 : 3); n++, this.due[key] -= 1)
        if (this.bits.length < cap){
          const b = makeBit(this.cover, ly, a.x, a.y, a.dx, a.dy, this.rnd, this.calm);
          if (a.mult > 1){ b.r *= 1.35; b.vx *= 1.4; b.vy *= 1.4; }     /* (two hands: bigger bits, flying further) */
          this.bits.push(b);
        }
      this.due[key] = Math.min(this.due[key], 3);
    }
  }

  /* add wear to a cell, and what follows: layers worn through, the cell clear, whose it is (who: the player, or -1 for the spreading) */
  _wear(who, n, w, hand){
    const T = this.cum, wb = this.wear[n];
    if (this.shield[n] || wb >= T[2] || !(w > 0)) return;
    const wa = Math.min(T[2], wb + w), eff = wa - wb, lb = this.layerOf(wb), la = this.layerOf(wa);
    this.wear[n] = wa; this.wl[lb] += eff; this.dirty.add(n);
    if (hand) hand.l[lb] += eff;
    if (this.out[n]){ if (wa >= T[2]) this.cells[n] = 1; return; }     /* (cover above everyone's reach: it wears and sounds like the rest, but is not counted) */
    if (wb <= 0 && wa > 0) this.started[0]++;
    if (wb <= T[0] && wa > T[0]) this.started[1]++;
    if (wb <= T[1] && wa > T[1]) this.started[2]++;
    if (who >= 0){ this.mine[who] += eff / T[2]; this.handNew += la - lb; }
    if (la > lb && who >= 0){ this.crossed += la - lb; this.crossLayer = Math.min(2, la - 1); }
    if (la === 3){
      this.cells[n] = 1; this.ink[n] = 1; this.painted++; this.wpaint += this.wt[n];
      if (who >= 0) this.score[who]++; else this.spreadN++;
    }
  }

  /* the cover above everyone's reach thins by itself as the picture below is uncovered, so it never looks stuck: its top layer wears as far as THIN of the way through,
     in step with how much of the picture is clear (it is never worn all the way, and is not counted: when the picture is done the whole cover clears) */
  _thin(){
    const want = this.cum[0] * THIN * Math.min(1, this.covered / DONE);
    for (let c = 0; c < this.out.length; c++){
      if (!this.out[c]) continue;
      const w = this.wear[c];
      if (want - w > this.cum[0] * 0.04){ this.wear[c] = want; this.dirty.add(c); }
    }
  }

  /* the wearing spreads: cells next to ones that are clear wear a little by themselves (nobody's, so no one's count goes up) */
  _spread(dt){
    const [gx, gy] = GRID, cl = (c) => this.cells[c] && !this.out[c];
    const edge = [];
    for (let c = 0; c < this.cells.length; c++){
      if (this.cells[c] || this.out[c]) continue;
      const x = c % gx, y = (c / gx) | 0; let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++){
        const xx = x + dx, yy = y + dy;
        if ((dx || dy) && xx >= 0 && xx < gx && yy >= 0 && yy < gy && cl(yy * gx + xx)){ near = true; break; }
      }
      if (near) edge.push(c);
    }
    for (const c of edge) this._wear(-1, c, SPREAD * dt * (0.5 + this.rnd()));
  }

  /* wear along a line: the grid's cells it passes over, by how far the hand has travelled (a resting hand wears nothing). s: the stroke
     { who, x0, y0, x1, y1, len, mult, l } - mult is PAIR when another hand is scrubbing near it */
  _stroke(s, aspect){
    const { who, x0, y0, x1, y1, len, mult } = s, r = this.k.brush / 2;
    if (len < 1e-5 || len > 1.2) return;                    /* (not moved; or a jump, not a stroke) */
    /* (scrubbing as fast as a hand can fly counts for no more than FAST screen heights a frame: beyond that it's flailing) */
    const gap = r * 0.5, steps = Math.max(1, Math.ceil(len / gap)), per = Math.min(len, FAST) / steps / gap * 0.375;
    const [gx, gy] = GRID;
    for (let st = 1; st <= steps; st++){
      const x = x0 + (x1 - x0) * st / steps, y = y0 + (y1 - y0) * st / steps;
      /* the cells within the brush (in screen heights, so it's round); the middle of the brush wears most */
      const cx0 = Math.max(0, Math.floor((x - r / aspect) * gx)), cx1 = Math.min(gx - 1, Math.floor((x + r / aspect) * gx));
      const cy0 = Math.max(0, Math.floor((y - r) * gy)), cy1 = Math.min(gy - 1, Math.floor((y + r) * gy));
      for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++){
        const mx = ((cx + 0.5) / gx - x) * aspect, my = (cy + 0.5) / gy - y, d2 = (mx * mx + my * my) / (r * r);
        if (d2 >= 1) continue;
        this._wear(who, cy * gx + cx, per * (1 - d2) * mult, s);
      }
      /* a tough patch under the brush: worn down much more slowly (two hands on it: TOUGH_PAIR each) */
      for (const p of this.patches){
        if (p.broke) continue;
        const reach = p.r + r * 0.6, mx = (x - p.x) * aspect, my = y - p.y, d2 = (mx * mx + my * my) / (reach * reach);
        if (d2 >= 1) continue;
        p.hp -= per * (1 - d2) * (mult > 1 ? TOUGH_PAIR : 1); p.who = who;
        if (p.hp <= 0) this._breakPatch(p, who, aspect);
      }
    }
    s.act = { x: x1, y: y1, dx: (x1 - x0) * 30, dy: (y1 - y0) * 30, l: s.l, mult };
  }

  /* a tough patch gives way: it cracks and bursts into chunks, with a pop, and the bit of cover under it falls away */
  _breakPatch(p, who, aspect){
    p.hp = 0; p.broke = 0.0001; this.chunkKind = p.kind;
    sfx.patchPop?.();
    const [gx] = GRID, W = 1920, H = 1080, px = p.x * W, py = p.y * H, rr = p.r * H;
    for (const b of chunkBurst(px, py, rr, p.kind, p.seed, this.calm ? 6 : 14)){
      const a = Math.atan2(b.y - py + rr * 0.2, b.x - px) , v = rr * (2.2 + this.rnd() * 2.2);
      this.chunks.push({ ...b, x: p.x, y: p.y, s: b.s / H, vx: Math.cos(a) * v / W * 1.2, vy: Math.sin(a) * v / H - 0.35 * p.r / 0.09, g: 1.5 + this.rnd() * 0.5, vr: (this.rnd() - 0.5) * 10, a: 1.1 });
    }
    this.bits.push(...burst(this.cover, this.calm ? 6 : 18, this.rnd).map(b => ({ ...b, x: p.x + (b.x - 0.5) * p.r * 2.4 / aspect, y: p.y + (b.y - 0.5) * p.r * 2.2 })));
    this._shield(aspect);
    /* the cover under it falls away: every cell it hid is worn right through (the hand that broke it gets the credit) */
    const [, gy] = GRID;
    for (let c = 0; c < this.cells.length; c++){
      const x = ((c % gx) + 0.5) / gx, y = (((c / gx) | 0) + 0.5) / gy;
      if (Math.hypot((x - p.x) * aspect, y - p.y) < p.r * 0.95) this._wear(who, c, this.cum[2] - this.wear[c] + 1e-9, null);
    }
  }

  /* the picture is uncovered: it comes alive, with its own sound, and a "+1" flies to the count */
  _uncovered(W, H){
    this.alive = 0.001; this.done++; this.gallery.push(this._pic());
    for (let i = 0; i < this.players; i++) if (this.mine[i] >= HELPED) this.stars[i]++;
    fanfare(sfx, this.cover);
    try { picOf(this._pic()).sound(sfx); } catch {}
    this.bits.push(...burst(this.cover, this.calm ? 10 : 36, this.rnd));
    const f = this.fit || { x: W * 0.5, y: H * 0.5 };
    this.j.score(f.x, f.y - H * 0.06, 1, { level: 2 });      /* (the shared score pop-up: the team's picture, so no player's colour: 0092) */
    this.fx.sparkle(f.x - W * 0.08, f.y - H * 0.05, 'touch.sunflower', 14); this.fx.sparkle(f.x + W * 0.1, f.y, 'earth.snow', 12);
    this.guess = null;
  }

  /* ---------- the finale ---------- */
  _startFinale(){
    const half = !this.alive && this.covered >= 0.05;
    this.fin = { t: 0, gift: half ? this._pic() : null, giftSound: false, confetti: 0, sweepFx: 0, gal: false,
      /* when the gallery comes up: after the gift has had its moment, or (a picture is just coming alive) after that has */
      galleryAt: half ? GIFT : this.alive ? Math.max(GALLERY_NO_GIFT, ALIVE - this.alive + 0.4) : GALLERY_NO_GIFT };
    this.guess = null;
    if (!this.alive) sfx.whoosh?.();
    this.moment.say('Everything clears!', { warn: !!this.alive });          /* (a big moment, 0092; the sweep's whoosh comes with it unless a picture is coming alive) */
  }
  _finale(dt, W, H){
    const f = this.fin; f.t += dt;
    if (this.alive) this.alive += dt;
    if (f.t >= SWEEP && f.gift && !f.giftSound){ f.giftSound = true; try { picOf(f.gift).sound(sfx); } catch {} sfx.hooray?.(); this.fx.sparkle(W * 0.5, H * 0.45, 'touch.sunflower', 16); }
    /* the sweep: sparkles along its edge */
    if (f.t < SWEEP && !this.calm){ f.sweepFx += dt; while (f.sweepFx > 0.06){ f.sweepFx -= 0.06; const x = W * (f.t / SWEEP) * 1.1, y = H * (0.1 + this.rnd() * 0.8); this.fx.sparkle(x, y, this.rnd() < 0.5 ? 'earth.snow' : 'touch.sunflower', 4); } }
    /* the gallery: confetti, in three bursts a little apart */
    if (f.t >= f.galleryAt){
      if (!f.gal){ f.gal = true; sfx.fanfare?.(); sfx.hooray?.(); this.moment.say('Look what we uncovered!', { warn: false }); }
      f.confetti -= dt;
      if (f.confetti <= 0){ f.confetti = 1.3; for (const x of [0.25, 0.5, 0.76]) this.fx.confetti(W * x, H * 0.14, this.calm ? 10 : 60, 1.8); }
    }
  }

  /* ---------- the canvases ---------- */

  /* the canvases for this screen size */
  _make(W, H){
    const key = W + 'x' + H;
    if (this.size === key || this._noCanvas) return;
    const mk = () => canvas(W, H), bg = mk(), sub = mk(), vis = [mk(), mk(), mk()];
    const R = Math.ceil(Math.max(W / GRID[0], H / GRID[1]) * 1.25), sprite = canvas(R * 2, R * 2);
    if (!bg || !sub || vis.some(v => !v) || !sprite){ this._noCanvas = true; return; }
    /* the little soft round that rubs a cell out */
    const s = sprite.getContext('2d'), g = s.createRadialGradient(R, R, 0, R, R, R);
    g.addColorStop(0, color('shade.ink')); g.addColorStop(0.55, color('shade.ink')); g.addColorStop(1, alpha('shade.ink', 0));
    s.fillStyle = g; s.fillRect(0, 0, R * 2, R * 2);
    this.size = key;
    this.cv = { bg, sub, vis, tex: [null, null, null], sprite, R };
    this.cvFresh = true; this.thumbs = null; this.sprites = {};
  }

  /* what has to be (re)made, a little at a time: the sky behind, then the layers' textures (one a frame, the top one first), then the
     rubbing out of what's already worn */
  _bake(W, H){
    const cv = this.cv, [gx, gy] = GRID;
    if (this.cvFresh){
      this.cvFresh = false; this.refit = false;
      this.bgOk = false; this.subOk = false; this.texOk = [false, false, false]; this.visOk = [false, false, false];
      this.drawn = [0, 1, 2].map(() => new Uint8Array(gx * gy));
    }
    if (this.refit){ this.refit = false; this.subOk = false; this.visOk = [false, false, false]; }
    if (!this.bgOk){ const b = cv.bg.getContext('2d'); b.clearRect(0, 0, W, H); background(b, W, H, this._pic()); this.bgOk = true; }
    const k = this.texOk.indexOf(false);
    if (k >= 0 && this.frames >= k){
      const t = cv.tex[k] || (cv.tex[k] = canvas(W, H));
      if (t){ const c = t.getContext('2d'); c.clearRect(0, 0, W, H); c.save(); this.cover.bake[k](c, W, H, dice(this.pics * 7919 + k * 131 + this.coverIx * 17)); c.restore(); }
      this.texOk[k] = true;
    }
    for (let j = 0; j < 3; j++){
      if (!this.texOk[j] || this.visOk[j] || !cv.tex[j]) continue;
      const c = cv.vis[j].getContext('2d'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.drawImage(cv.tex[j], 0, 0);
      this.visOk[j] = true; this.drawn[j].fill(0);
      for (let n = 0; n < this.cells.length; n++) this.dirty.add(n);        /* (everything worn so far is rubbed out of it again) */
    }
    if (!this.subOk && (this.painted > 0 || this.fin) && !this.alive){
      const c = cv.sub.getContext('2d'); c.clearRect(0, 0, W, H);
      paint(c, W, H, this._pic(), this.t, 0, this.fit || { s: H / 900, x: W * 0.5, y: H * 0.45 }); this.subOk = true;
    }
  }

  /* rub out the cells whose wear has moved on: a soft round, as much as it has moved since it was last drawn */
  _sync(W, H){
    if (!this.dirty.size) return;
    const cv = this.cv, [gx, gy] = GRID, cw = W / gx, ch = H / gy, R = cv.R;
    for (let j = 0; j < 3; j++){
      if (!this.visOk[j]) continue;
      const c = cv.vis[j].getContext('2d'), dr = this.drawn[j]; c.globalCompositeOperation = 'destination-out';
      for (const n of this.dirty){
        const p = this.prog(this.wear[n], j), q = p >= 1 ? 7 : Math.floor(p * 6), d = dr[n];
        if (q <= d) continue;
        const h = (n * 2654435761 >>> 0) / 4294967296, jx = (h - 0.5) * cw * 0.3, jy = (((h * 977) % 1) - 0.5) * ch * 0.3;
        c.globalAlpha = q === 7 ? 1 : (q - d) / (6 - d);
        c.drawImage(cv.sprite, ((n % gx) + 0.5) * cw + jx - R, (((n / gx) | 0) + 0.5) * ch + jy - R);
        dr[n] = q;
      }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    this.dirty.clear();
  }

  /* a standing patch, drawn once into a little canvas of its own and copied every frame */
  _patchSprite(p, W, H){
    const rr = Math.round(p.r * H), key = p.kind + rr + '|' + p.seed;
    this.sprites = this.sprites || {};
    if (this.sprites[key] === undefined){
      const w = Math.ceil(rr * 3.2), h = Math.ceil(rr * 3.2), cv = canvas(w, h);
      if (cv) toughPatch(cv.getContext('2d'), w / 2, h * 0.42, rr, p.kind, { seed: p.seed });
      this.sprites[key] = cv ? { cv: cv.canvas || cv, w, h, cx: w / 2, cy: h * 0.42 } : null;
    }
    return this.sprites[key];
  }
  _drawPatches(c, W, H, melt){
    for (const p of this.patches){
      const x = p.x * W, y = p.y * H, rr = p.r * H;
      if (p.broke){
        const u = Math.min(1, p.broke / 0.35);
        c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, p.broke - 0.3) / 0.45) * (1 - melt);
        toughPatch(c, x, y, rr, p.kind, { seed: p.seed, broken: Math.max(0.05, u) });
        c.restore();
      } else if (melt < 1){
        const sp = this._patchSprite(p, W, H);
        c.globalAlpha = 1 - melt;
        if (sp) c.drawImage(sp.cv, x - sp.cx, y - sp.cy); else toughPatch(c, x, y, rr, p.kind, { seed: p.seed });
        c.globalAlpha = 1;
      }
    }
  }

  draw(c, W, H){
    this._make(W, H);
    const pic = this._pic(), f = this.fin, fit = this.fit || { s: H / 900, x: W * 0.5, y: H * 0.45 };
    const melt = this.alive ? Math.min(1, this.alive / 0.8) : 0;       /* when it's alive the cover melts away */
    const inGallery = f && f.gal;
    if (this._noCanvas){
      c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
      if (this.alive) paint(c, W, H, pic, this.t, this.alive, fit);
    } else {
      const cv = this.cv; this._bake(W, H); this._sync(W, H); this.frames++;
      c.drawImage(cv.bg, 0, 0);
      if (!inGallery){
      /* the picture: nothing of it is drawn until some of it is uncovered (and then it only shows through the holes) */
      const gift = f && f.gift && f.t >= SWEEP, giftAge = gift ? f.t - SWEEP : 0;
      if (this.alive) paint(c, W, H, pic, this.t, this.alive, fit);
      else if (gift) paint(c, W, H, pic, this.t, giftAge + 0.001, fit);
      else if ((this.painted > 0 || f) && this.subOk){ c.drawImage(cv.sub, 0, 0); this.shown++; }
      /* the covers, the deepest layer first (a layer only matters once the one above has begun to wear; when it's alive they melt away; in the finale they sweep off) */
      if (melt < 1 && !(f && f.t >= SWEEP)){
        c.save();
        if (f && !this.alive){ const u = Math.min(1, f.t / SWEEP), sx = W * (u * 1.25 - 0.1); c.beginPath(); c.moveTo(sx, 0); c.lineTo(W, 0); c.lineTo(W, H); c.lineTo(sx - H * 0.25, H); c.closePath(); c.clip(); }
        else if (this.roll < ROLL){ c.translate(0, -H * (1 - easeOut(this.roll / ROLL))); }
        c.globalAlpha = 1 - melt;
        for (let j = 2; j >= 0; j--) if (this.visOk[j] && (j === 0 || this.started[j - 1] > 0)) c.drawImage(cv.vis[j], 0, 0);
        c.globalAlpha = 1;
        if (!f || this.alive) this._drawPatches(c, W, H, melt);
        else if (f.t < SWEEP) this._drawPatches(c, W, H, 0);
        c.restore();
      }
      } else this._gallery(c, W, H);
    }
    if (!fxState.hidden){
      for (const b of this.bits) drawBit(c, b, W, H);
      c.globalAlpha = 1;
      for (const g of Object.values(this.glows)){ c.globalAlpha = Math.min(1, g.life / 0.12); doubleGlow(c, g.x * W, g.y * H, H * 0.1, this.t * 3); }
      c.globalAlpha = 1;
      if (this.chunks.length) drawChunks(c, this.chunks.map(b => ({ ...b, x: b.x * W, y: b.y * H, s: b.s * H, a: Math.min(1, b.a) })), this.chunkKind || 'sand');
      this.fx.draw(c);
    }
    c.globalAlpha = 1;
    /* "What is it?": a big bubble that pops up and settles, with its tail to the picture */
    if (this.guess && !this.alive){
      const g = this.guess, pop = Math.min(1, g.t / 0.4), out = Math.min(1, (GUESS_SECS - g.t) / 0.35);
      c.save(); c.globalAlpha = Math.max(0, out);
      whatIsIt(c, W * 0.2, H * 0.3, W * 0.3, H * 0.19, fit.x - W * 0.12, fit.y, { pop, t: g.t });
      c.restore();
    }
    this.j.draw(c, H);
    this.avatars.drawMitts(c, W, H, this.players);
  }

  /* the gallery of what the team uncovered (one row, or two when there are many), each picture framed with the sky it had */
  _gallery(c, W, H){
    const ids = this.gallery.length ? this.gallery : (this.fin.gift ? [this.fin.gift] : []);
    if (!ids.length) return;
    this.thumbs = this.thumbs || {};
    const rows = ids.length > 5 ? [ids.slice(0, Math.ceil(ids.length / 2)), ids.slice(Math.ceil(ids.length / 2))] : [ids];
    const lay = this._galleryLayout(W, H, rows);
    rows.forEach((row, r) => {
      gallery(c, W / 2, lay[r].cy, lay[r].rowW, row.map((id) => ({ paint: (g, x, y, w, h) => this._thumb(g, id, x, y, w, h, W, H) })), { t: this.fin.t - this.fin.galleryAt });
    });
  }
  /* where each row hangs: each row's string above its own frames and below the row above (see galleryMetrics); shrunk to fit the height */
  _galleryLayout(W, H, rows){
    const per = rows.length > 1 ? 0.15 : 0.19;
    let rw = rows.map((row) => Math.min(W * 0.93, W * (per * row.length + 0.015 * (row.length - 1))));
    const span = (w) => { const m = rows.map((row, r) => galleryMetrics(w[r], row.length)); return m[0].up + (rows.length - 1) * m[0].step + m[0].down; };
    const k = Math.min(1, H * 0.94 / span(rw));
    rw = rw.map((w) => w * k);
    const m0 = galleryMetrics(rw[0], rows[0].length), top = (H - span(rw)) / 2 + m0.up;
    return rows.map((row, r) => ({ rowW: rw[r], cy: top + r * m0.step }));
  }
  _thumb(g, id, x, y, w, h, W, H){
    const key = id + '|' + Math.round(w) + 'x' + Math.round(h);
    let t = this.thumbs[key];
    if (t === undefined){
      const cv = canvas(w, h);
      if (cv){ const q = cv.getContext('2d'), k = h / H, ox = (w - W * k) / 2; q.save(); q.translate(ox, 0); q.scale(k, k); background(q, W, H, id);
        const p = picOf(id), s = Math.min(H / 900, H * 0.8 / (p.extent[1] - p.extent[0]));
        paint(q, W, H, id, 1.3, 0, { s, x: W / 2, y: H * 0.5 - (p.extent[0] + p.extent[1]) / 2 * s }); q.restore(); }
      t = this.thumbs[key] = cv ? (cv.canvas || cv) : null;
    }
    if (t) g.drawImage(t, x, y); else { g.fillStyle = color('sky.mid'); g.fillRect(x, y, w, h); }
  }

  /* the words: what to do with this cover, then what the picture is */
  _words(){
    const f = this.fin, p = picOf(this._pic());
    let text, icon;
    if (f && f.gal){ text = 'Hooray!'; icon = 'star'; }
    else if (f && f.gift && f.t >= SWEEP){ text = `A gift - ${p.say}!`; icon = p.icon; }
    else if (f){ text = 'Wheee!'; icon = 'sparkles'; }
    else if (this.alive){ text = `Look - ${p.say}!`; icon = p.icon; }
    else { text = this.cover.hint; icon = this.cover.icon; }
    if (text !== this.sayText){ this.sayText = text; this.sayAt = this.t; }      /* (the words ease in when they change) */
    return { icon, text, t: this.t - this.sayAt };
  }

  /* the move card: which move the card in the corner shows right now, or null for none (show it for the first few seconds) */
  card(){ return this.t < 8 ? 'scrub' : null; }
  /* no goal bar (a picture is a surprise: nothing says how far there is to go); the badge is the team's number: the pictures uncovered so far */
  hud(){ return { score: this.score, showLives: false, hideScore: true, words: this._words(), badge: { icon: 'star', value: this.done }, moment: this.moment.spec }; }
  /* big arm sweeps go everywhere; Back on the remote still pauses */
  pausable(){ return false; }
  /* one team number (owner): no per-player numbers on the results; the shell asks teamTotal() for the big count */
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: 0, color: PLAYER_COLORS[i], quiet: true });      /* (quiet: the results show no number for a player) */
    }
    return rows;
  }
  teamTotal(){ return this.done; }
  /* nobody beats anybody: with two or more, it's a tie */
  winner(){
    const played = this.score.slice(0, this.players).map((s, i) => i).filter(i => this.score[i] > 0 || pose.players[i].present);
    return played.length < 2 ? null : -1;
  }
  summary(n = 1){
    const w = n > 1 ? 'Together you uncovered' : 'You uncovered';
    return this.done ? `${w} ${this.done} ${this.done === 1 ? 'picture' : 'pictures'}!` : 'Lovely scrubbing!';
  }
  value(){ return this.done; }
}

/* ---------- the sky behind every picture ---------- */

/* the sky behind every picture: a soft wash (its top colour is the picture's own, sky-pictures.js), hills, a few clouds */
export function background(c, W, H, pic){
  const g = c.createLinearGradient(0, 0, 0, H * 0.85);
  const top = color(skyOf(pic));
  g.addColorStop(0, top); g.addColorStop(1, color('touch.sunflower', 'light'));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(W * 0.15, H * 0.15, 10, W * 0.15, H * 0.15, H * 0.6);
  sun.addColorStop(0, alpha('sky.sun', 0.85)); sun.addColorStop(1, alpha('sky.sun', 0)); c.fillStyle = sun; c.fillRect(0, 0, W, H);
  for (const [x, y, w] of [[0.2, 0.22, 0.12], [0.82, 0.16, 0.14], [0.72, 0.62, 0.09], [0.12, 0.6, 0.08]]){
    c.globalAlpha = 0.85; c.fillStyle = color('earth.snow');
    c.beginPath(); c.ellipse(x * W, y * H, w * W, w * W * 0.18, 0, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(x * W + w * W * 0.2, y * H - w * W * 0.08, w * W * 0.55, w * W * 0.15, 0, 0, 6.2832); c.fill();
    c.globalAlpha = 1;
  }
  for (const [y, col, amp] of [[0.82, color('meadow.soft'), 0.05], [0.9, color('meadow.grass'), 0.04]]){
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += W / 40) c.lineTo(x, H * (y - amp * (0.5 + 0.5 * Math.sin(x / W * 7 + y * 10))));
    c.lineTo(W, H); c.closePath(); c.fill();
  }
  if (skyOf(pic) === 'meadow.far'){
    for (let i = 0; i < 40; i++){ const x = ((i * 0.618) % 1) * W, y = H * (0.88 + ((i * 0.37) % 1) * 0.1); c.fillStyle = [color('touch.sunflower'), color('touch.bubblegum'), color('earth.snow')][i % 3]; c.beginPath(); c.arc(x, y, H * 0.008, 0, 6.2832); c.fill(); }
  }
}
