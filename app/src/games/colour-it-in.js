/* Colour It In (LABS, a test game): a calm colouring book as big as the TV. A picture in thick ink lines fills the whole screen - a fish in the sea, a
   house on a hill, a rocket in space, a butterfly in a meadow - and your arms are the brushes. Wave a hand over a space and it paints in that space's own
   colour; paint never goes over the lines (a stroke only paints the space the hand is in). When most of a space is painted it fills in smoothly with a
   soft bell and a sparkle, each bell a note higher. When the whole picture is coloured in it comes alive for a few seconds (the fish swims, the sun
   turns, the butterfly flaps), then the page turns to the next picture.

   CALM (0104): nobody wins and nobody is scored against anybody. One team number (pictures coloured in) in the badge, a together result ("We did it!"),
   the clock stays soft (no red, no ticks) and the music stays low and winds down at the end. Nothing is lost by resting; a child alone, or a child who
   paints one spot, still gets there: a space that stalls is filled in for them after a while (STALL), and the spaces nobody can reach (the sun, high up)
   fill themselves in when half of the picture is done, as a little surprise.

   Body tracking only: the hands are the tracker's wrists (p.hands), as in every game. No camera picture is drawn. No new song: the Orlis sound plays.

   THE ROUND (a short round, 0079: 90 s, the owner's answer to "2 or 3 minutes?"): pictures one after another, about 25-30 s each for a child alone (two or three in the round); the last FINALE seconds colour in what is left of
   the picture on screen as a gift (it does not count) and then show every picture the family coloured, framed, with soft confetti.

   The pictures are data (colour-pictures.js): regions in a 1920 x 1080 design space. Each space keeps its own small canvas of brush strokes, drawn clipped
   to its outline, so a stroke can never cross a line; what is painted is counted on a coarse grid (GX x GY) of the region map. */
import { color, alpha } from './assets/palette.js';
import { pose, PLAYER_COLORS, MAX_PLAYERS } from '../tracking/pose.js';
import { sfx } from '../audio/sound.js';
import { Avatars } from '../ui/avatars.js';
import { createFx } from '../ui/juice.js';
import { fxState } from './common.js';
import { MomentSlot } from './moments.js';
import { Reach } from './reach.js';
import { PICTURES, PICTURE_IDS, pictureOf, DW, DH, regionAt, regionMap, regionBox, regionPath, detailPath, groupTransform } from './colour-pictures.js';

/* the round (a short round, 0079) and its finale */
export const ROUND = 90, FINALE = 15;
/* the brush: its radius in design pixels (of 1080 high); a space fills in once FILL of the part of it the players can reach is painted (FILL_MORE more
   for each player after the first, up to FILL_MAX: a family has more brushes; with the playtest rig a child alone colours 3-4 pictures, a grown-up
   alone 2, a family of four about 4) */
export const BRUSH = 76, FILL = 0.62, FILL_MORE = 0.07, FILL_MAX = 0.84;
export const fillFor = (players) => Math.min(FILL_MAX, FILL + FILL_MORE * Math.max(0, (players || 1) - 1));
/* the region grid (cells of 20 design pixels) and the strokes' canvases (at RES of the design size) */
export const GX = 96, GY = 54, RES = 0.5;
/* a space with fewer reachable cells than this is out of reach: it fills itself in */
export const MIN_CELLS = 6;
/* nothing filled in for STALL seconds while painting: the most-painted space (at least HELP of it, less the longer it waits) fills in by itself */
export const STALL = 6, HELP = 0.25;
/* the picture comes alive for ALIVE seconds, then the page turns (TURN) */
export const ALIVE = 4.5, TURN = 1.1;
/* the finale: the gift sweep, then the gallery */
export const SWEEP = 1.6, GALLERY_AT = 4.2;
/* the reachable band is looked at again every REACH_EVERY seconds, with SLACK (picture heights) above and below */
const REACH_EVERY = 0.5, SLACK = 0.03;
/* a hand that jumps further than this (picture heights) in one frame starts a new stroke (a lost and found wrist, not a sweep) */
const JUMP = 0.45;
const INK = 'shade.ink', PAPER = 'shade.card';

export default {
  id: 'colour-it-in', moods: ['calm'], unit: 'pictures', done: ['pictures', 'coloured'], name: 'Colour It In', stars: 1, accent: color('thing.teal'), secs: ROUND,
  moves: ['scrub'], lastTicks: false,
  create(n){ return new ColourItIn(n); },
  /* the pacing checker's timeline (src/games/pacing.js; `node tools/pacing-check.mjs colour-it-in`) */
  timeline(){ return timeline(); }
};

/* ----------------------------------------------------------------------------------------------------------------------------------------
   THE PACING TIMELINE (0070, 0079). Pictures come one after another, so the checker gets the nominal round: a picture is coloured in in about 25 s (PER_PICTURE; 75 s of play, then the finale).
   Painting is the main move and is asked all the time (so the first 15 s teach it, 0079); an "ask" every 4 s is the next space to fill (cued 2 s ahead: the space is half painted). The
   surprises: the out-of-reach spaces fill themselves in at half a picture (12.5 s in), the picture comes alive at 25 s, so one about every 12.5 s; the celebration is the finale
   (the gift, then the gallery) from 75 s. Zones: three pictures of 25 s and the finale (the last 15 s).
   ---------------------------------------------------------------------------------------------------------------------------------------- */
export const PER_PICTURE = 25;
export const ZONES = [
  { id: 'first-picture', t0: 0, t1: 25, kind: 'zone', energy: 'warm' },
  { id: 'second-picture', t0: 25, t1: 50, kind: 'zone', energy: 'build' },
  { id: 'third-picture', t0: 50, t1: 75, kind: 'zone', energy: 'peak' },
  { id: 'gift-and-gallery', t0: 75, t1: ROUND, kind: 'finale', energy: 'finale' }
];
export function timeline(){
  const moments = [], cues = [];
  for (let t = 4; t <= ROUND - FINALE - 2; t += 4){ moments.push({ t, move: 'scrub', kind: 'action' }); cues.push({ t: t - 2, move: 'scrub' }); }
  for (let p = 0; p * PER_PICTURE < ROUND - FINALE; p++){
    const t0 = p * PER_PICTURE;
    if (t0 + PER_PICTURE / 2 < ROUND - FINALE) moments.push({ t: t0 + PER_PICTURE / 2, move: 'magic-fill', kind: 'surprise' });
    if (t0 + PER_PICTURE <= ROUND - FINALE) moments.push({ t: t0 + PER_PICTURE, move: 'comes-alive', kind: 'surprise' });
  }
  moments.push({ t: ROUND - FINALE, move: 'celebrate', kind: 'surprise' });
  moments.sort((a, b) => a.t - b.t); cues.sort((a, b) => a.t - b.t);
  return { secs: ROUND, short: true, zones: ZONES.map(z => ({ ...z })), moments, moves: { main: 'scrub', extra: [] }, cues };
}

const canvas = (w, h) => {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  const g = cv.getContext ? cv.getContext('2d') : null;
  return g ? { cv, g } : null;
};
const wantsCalm = () => { try { return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const ease = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* One picture being coloured in: its region map, what is painted, and each space's state. Pure (no canvas) apart from the strokes' canvases. */
export class Page {
  constructor(id, { canvases = true } = {}){
    this.pic = pictureOf(id); this.id = this.pic.id;
    this.map = regionMap(this.pic, GX, GY);
    this.painted = new Uint8Array(GX * GY);
    this.reach = new Uint8Array(GX * GY).fill(1);
    this.regions = this.pic.regions.map((r, i) => {
      const box = regionBox(r), cells = [];
      for (let k = 0; k < this.map.length; k++) if (this.map[k] === i) cells.push(k);
      const ink = canvases && !r.fixed ? canvas((box[2] - box[0]) * RES, (box[3] - box[1]) * RES) : null;
      return { r, i, box, cells, ink, flood: r.fixed ? 1 : -1, by: -1, last: null };
    });
    this.blooms = 0; this.started = false;
  }
  /* the spaces still to colour (not fixed, not filled in) */
  get open(){ return this.regions.filter(s => !s.r.fixed && s.flood < 0); }
  get finished(){ return this.open.length === 0; }
  reachableCells(s){ let n = 0; for (const k of s.cells) n += this.reach[k]; return n; }
  /* how much of a space is painted: of the part that can be reached */
  progress(s){
    let n = 0, p = 0;
    for (const k of s.cells) if (this.reach[k]){ n++; p += this.painted[k]; }
    return n ? p / n : 0;
  }
  outOfReach(s){ return this.reachableCells(s) < MIN_CELLS; }
  /* the middle of what can be reached of a space (design pixels), for its sparkle */
  middle(s){
    let x = 0, y = 0, n = 0;
    for (const k of s.cells) if (this.reach[k] || this.outOfReach(s)){ x += (k % GX + 0.5) * DW / GX; y += (Math.floor(k / GX) + 0.5) * DH / GY; n++; }
    return n ? [x / n, y / n] : [(s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2];
  }
  /* the reachable rows: [top, bottom] bands (fractions of the height); none: everything */
  setReach(bands){
    for (let j = 0; j < GY; j++){
      const y = (j + 0.5) / GY, on = !bands || !bands.length || bands.some(([a, b]) => y >= a - SLACK && y <= b + SLACK) ? 1 : 0;
      this.reach.fill(on, j * GX, (j + 1) * GX);
    }
  }
  /* one dab of the brush at (x, y) design pixels into space i (only its own cells); the new cells painted */
  dab(i, x, y, r = BRUSH){
    const s = this.regions[i];
    if (!s || s.r.fixed || s.flood >= 0) return 0;
    const cw = DW / GX, ch = DH / GY;
    const i0 = Math.max(0, Math.floor((x - r) / cw)), i1 = Math.min(GX - 1, Math.floor((x + r) / cw));
    const j0 = Math.max(0, Math.floor((y - r) / ch)), j1 = Math.min(GY - 1, Math.floor((y + r) / ch));
    let n = 0;
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++){
      const at = j * GX + k;
      if (this.map[at] !== i || this.painted[at]) continue;
      const dx = (k + 0.5) * cw - x, dy = (j + 0.5) * ch - y;
      if (dx * dx + dy * dy <= r * r){ this.painted[at] = 1; n++; }
    }
    if (n) this.started = true;
    return n;
  }
  /* fill a space in (it starts its smooth fill) */
  bloom(s, by = -1){
    if (s.r.fixed || s.flood >= 0) return false;
    s.flood = 0; s.by = by; this.blooms++;
    for (const k of s.cells) this.painted[k] = 1;
    return true;
  }
  step(dt){ for (const s of this.regions) if (s.flood >= 0 && s.flood < 1) s.flood = Math.min(1, s.flood + dt / 0.7); }
}

class ColourItIn {
  constructor(players){
    this.players = players; this.fill = fillFor(players);
    this.score = Array.from({ length: MAX_PLAYERS }, () => 0);     /* cells each player painted (kept inside: never shown) */
    this.t = 0; this.over = false; this.done = 0;
    this.rnd = Math.random;
    this.calm = wantsCalm();
    this.order = []; this.gallery = [];
    this.page = null; this.old = null;          /* the picture now; the one turning away */
    this.phase = 'paint'; this.phaseT = 0;      /* paint, alive (the picture coming alive), turn (the page turning) */
    this.last = {};                             /* each hand's last place (design pixels) and the space it was painting */
    this.reaches = Array.from({ length: MAX_PLAYERS }, () => new Reach());
    this.reachT = 0; this.still = 0; this.auto = []; this.autoT = 0; this.magic = false;
    this.moment = new MomentSlot();
    this.avatars = new Avatars();
    this.fin = null;
    this.sayText = ''; this.sayAt = 0;
    this.W = 1920; this.H = 1080; this.fxScale = 0;
    this._ensureFx(1080);
    this._next();
  }

  _ensureFx(H){
    const sc = Math.max(0.3, H / 1080);
    if (this.fxScale === sc) return;
    this.fxScale = sc; this.fx = createFx({ scale: sc, seed: 7, reduced: this.calm });
  }
  /* the next picture: a shuffled order with no repeats until all have been seen, never the same one twice in a row */
  _next(){
    if (!this.order.length){
      this.order = shuffle(PICTURE_IDS.slice(), this.rnd);
      if (this.page && this.order[0] === this.page.id) this.order.push(this.order.shift());
    }
    this.page = new Page(this.order.shift());
    this._reach(true);
    this.still = 0; this.auto = []; this.magic = false; this.last = {};
  }
  _reach(force){
    if (!force && this.reachT < REACH_EVERY) return;
    this.reachT = 0;
    if (pose.mouse.active){ this.page.setReach(null); return; }
    const bands = [];
    for (let i = 0; i < this.players; i++){ const p = pose.players[i], r = this.reaches[i]; if (p && p.present && r.ready) bands.push([r.top, r.bottom]); }
    this.page.setReach(bands);
  }

  /* ---- each frame ---- */
  step(dt, W, H){
    this.t += dt; this.W = W; this.H = H; this._ensureFx(H);
    this.moment.step(dt); this.fx.step(dt); this.avatars.step(dt, this.players);
    for (let i = 0; i < this.players; i++){ const p = pose.players[i]; if (p && p.present) this.reaches[i].step(dt, p, pose.mouse.active); }
    this.reachT += dt; this._reach(false);
    this.page.step(dt); if (this.old) this.old.step(dt);
    if (this.fin){ this._finale(dt); return; }
    if (this.t >= ROUND - FINALE){ this._startFinale(); return; }
    this.phaseT += dt;
    if (this.phase === 'paint'){
      this._paint();
      this._autoFill(dt);
      if (this.page.finished && !this.auto.length) this._comesAlive();
    } else if (this.phase === 'alive'){
      if (this.phaseT >= ALIVE){ this.old = this.page; this._next(); this.phase = 'turn'; this.phaseT = 0; sfx.whoosh?.(); }
    } else if (this.phase === 'turn'){
      if (this.phaseT >= TURN){ this.old = null; this.phase = 'paint'; this.phaseT = 0; }
    }
  }
  /* the hold after "Finished!" and the results' backdrop: effects and the coming alive keep moving; nothing is painted */
  holdStep(dt, W, H){
    this.W = W; this.H = H; this.fx.step(dt); this.moment.step(dt); this.page.step(dt);
    if (this.fin) this.fin.t += dt; else this.phaseT += dt;
  }

  /* every hand paints a stroke from where it was to where it is, into the space under each step of it */
  _paint(){
    const page = this.page, step = BRUSH * 0.45;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present){ delete this.last[i + 'l']; delete this.last[i + 'r']; continue; }
      const hands = pose.mouse.active ? [['r', p.hands.right]] : [['l', p.hands.left], ['r', p.hands.right]];
      for (const [k, h] of hands){
        const key = i + k;
        if (!h || !(h.x >= -0.05 && h.x <= 1.05 && h.y >= -0.05 && h.y <= 1.05)){ delete this.last[key]; continue; }
        const x = h.x * DW, y = h.y * DH;
        let from = this.last[key];
        if (from && Math.hypot(x - from.x, y - from.y) > JUMP * DH) from = null;
        const n = from ? Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / step)) : 1;
        let prev = from ? { x: from.x, y: from.y, ri: from.ri } : null;
        for (let s = from ? 1 : 0; s <= n; s++){
          const u = from ? s / n : 1, px = from ? from.x + (x - from.x) * u : x, py = from ? from.y + (y - from.y) * u : y;
          const ri = regionAt(page.pic, px, py);
          const got = ri >= 0 ? page.dab(ri, px, py) : 0;
          if (got){ this.score[i] += got; this._touched(ri, i); }
          if (ri >= 0 && !page.regions[ri].r.fixed && page.regions[ri].flood < 0) this._ink(page.regions[ri], prev && prev.ri === ri ? prev : null, px, py);
          prev = { x: px, y: py, ri };
        }
        this.last[key] = { x, y, ri: prev ? prev.ri : -1 };
      }
    }
  }
  /* a space was painted: is it full enough to fill in? */
  _touched(ri, who){
    const s = this.page.regions[ri];
    if (s.flood >= 0 || this.page.outOfReach(s)) return;
    if (this.page.progress(s) >= this.fill) this._bloom(s, who);
  }
  _bloom(s, who = -1){
    if (!this.page.bloom(s, who)) return;
    this.still = 0;
    sfx.bloom?.(this.page.blooms - 1);
    const [x, y] = this.page.middle(s), sx = this.W / DW, sy = this.H / DH;
    this.fx.sparkle(x * sx, y * sy, s.r.col, this.calm ? 4 : 10);
    if (who >= 0 && !this.calm) this.fx.sparkle(x * sx, y * sy, 'earth.snow', 5);
    /* half the picture done: the spaces nobody can reach fill themselves in, one after another (a little surprise) */
    const open = this.page.open, all = this.page.regions.filter(q => !q.r.fixed).length;
    if (!this.magic && open.length <= all / 2){
      this.magic = true;
      for (const q of open) if (this.page.outOfReach(q)) this.auto.push(q);
      if (this.auto.length) sfx.twinkle?.();
    }
  }
  /* the spaces filled in by themselves: the out-of-reach ones (queued, a quarter of a second apart) and, after STALL seconds of nothing, the most painted */
  _autoFill(dt){
    const page = this.page;
    /* everything that can be reached is done: the rest fill themselves in */
    if (!this.auto.length && page.open.length && page.open.every(s => page.outOfReach(s))){ this.auto.push(...page.open); sfx.twinkle?.(); }
    if (this.auto.length){
      this.autoT += dt;
      if (this.autoT >= 0.25){ this.autoT = 0; const s = this.auto.shift(); if (s.flood < 0) this._bloom(s); }
      return;
    }
    if (!page.started) return;
    this.still += dt;
    /* the help grows with the wait: after STALL seconds a space at least HELP painted, and by twice STALL any space (the most painted), so a picture
       never sticks on a space a small child can't get to (the bottom of the grass, a fin high up) */
    if (this.still >= STALL){
      const need = HELP * Math.max(0, 1 - (this.still - STALL) / STALL);
      let best = null, bp = -1;
      for (const s of page.open){ const p = page.progress(s); if (p >= need && p > bp){ bp = p; best = s; } }
      if (best){ this._bloom(best); this.still = STALL * 0.5; }
    }
  }
  _comesAlive(){
    this.phase = 'alive'; this.phaseT = 0;
    this.done++; this.gallery.push(this.page.id);
    sfx.happy?.(); sfx.sparkles?.();
    this.moment.say(cap(this.page.pic.say) + '!', { warn: false });
    if (!this.calm) for (const x of [0.3, 0.7]) this.fx.confetti(this.W * x, this.H * 0.2, 18, 1.2);
  }

  /* ---- the finale: what is left of the picture is coloured in as a gift (it does not count), then the gallery ---- */
  _startFinale(){
    const gift = this.phase === 'paint' && this.page.started && !this.page.finished;
    this.fin = { t: 0, gift, swept: new Set(), gal: false, confetti: 0 };
    this.old = null;
    if (gift) sfx.whoosh?.();
    if (this.phase === 'turn' || (this.phase === 'paint' && !gift)) this.fin.t = GALLERY_AT;     /* (a blank page: straight to the gallery) */
    else if (this.phase === 'alive') this.fin.t = Math.max(0, GALLERY_AT - Math.max(1.2, ALIVE - this.phaseT));
  }
  _finale(dt){
    const f = this.fin; f.t += dt; this.phaseT += dt;
    if (f.gift && f.t < SWEEP + 0.1){
      const edge = DW * Math.min(1, f.t / SWEEP) * 1.05;
      for (const s of this.page.open) if ((s.box[0] + s.box[2]) / 2 <= edge && !f.swept.has(s.i)){ f.swept.add(s.i); this.page.bloom(s); const [x, y] = this.page.middle(s); this.fx.sparkle(x * this.W / DW, y * this.H / DH, s.r.col, this.calm ? 3 : 7); sfx.bloom?.(f.swept.size); }
      if (f.t >= SWEEP){ for (const s of this.page.open) this.page.bloom(s); this.phase = 'alive'; this.phaseT = 0; sfx.happy?.(); this.moment.say(cap(this.page.pic.say) + '!', { warn: false }); }
    }
    if (f.t >= GALLERY_AT){
      if (!f.gal){ f.gal = true; sfx.sparkles?.(); this.moment.say(this.gallery.length > 1 ? 'Look at our pictures!' : this.gallery.length ? 'Look at our picture!' : 'What a lovely picture!', { warn: false }); }
      f.confetti -= dt;
      if (f.confetti <= 0){ f.confetti = 1.8; for (const x of [0.25, 0.75]) this.fx.confetti(this.W * x, this.H * 0.12, this.calm ? 6 : 26, 1.4); }
    }
  }

  /* ---- the strokes ---- */
  _ink(s, prev, x, y){
    const k = s.ink; if (!k) return;
    const g = k.g, ox = s.box[0], oy = s.box[1];
    const ax = ((prev ? prev.x : x) - ox) * RES, ay = ((prev ? prev.y : y) - oy) * RES, bx = (x - ox) * RES, by = (y - oy) * RES;
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = color(s.r.col); g.lineWidth = BRUSH * 2 * RES;
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx + (prev ? 0 : 0.01), by); g.stroke();
    /* bristles: a lighter and a deeper streak beside the middle of the stroke, so it reads as brushed paint */
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, o = BRUSH * 0.45 * RES;
    g.lineWidth = BRUSH * 0.32 * RES;
    g.globalAlpha = 0.35; g.strokeStyle = color(s.r.col, 'light');
    g.beginPath(); g.moveTo(ax + nx * o, ay + ny * o); g.lineTo(bx + nx * o + 0.01, by + ny * o); g.stroke();
    g.globalAlpha = 0.18; g.strokeStyle = color(s.r.col, 'shade');
    g.beginPath(); g.moveTo(ax - nx * o, ay - ny * o); g.lineTo(bx - nx * o + 0.01, by - ny * o); g.stroke();
    g.restore();
  }

  /* ---- drawing ---- */
  draw(c, W, H){
    c.save();
    c.fillStyle = color(PAPER); c.fillRect(0, 0, W, H);
    c.scale(W / DW, H / DH);
    if (this.fin && this.fin.gal) this._gallery(c);
    else {
      const aliveT = this.phase === 'alive' ? this.phaseT : -1;
      drawPage(c, this.page, aliveT);
      if (this.phase === 'turn' && this.old) this._turning(c);
    }
    c.restore();
    if (this.phase === 'paint' && !this.fin) this._brushes(c, W, H);
    if (!fxState.hidden) this.fx.draw(c);
    c.globalAlpha = 1;
    this.avatars.drawMitts(c, W, H, this.players);
  }
  /* the picture that was just coloured in shrinks away into the badge's corner as the new page shows under it */
  _turning(c){
    const u = ease(this.phaseT / TURN), k = 1 - 0.86 * u, x = (DW * 0.84) * u, y = (DH * 0.86) * u;
    c.save(); c.globalAlpha = 1 - u * 0.7;
    c.translate(x, y); c.scale(k, k);
    c.shadowColor = alpha(INK, 0.25); c.shadowBlur = 30; c.fillStyle = color(PAPER); c.fillRect(-14, -14, DW + 28, DH + 28); c.shadowBlur = 0; c.shadowColor = 'transparent';
    drawPage(c, this.old, ALIVE);
    c.restore();
  }
  /* under each hand: a soft disc in the colour it will paint, the size of the brush */
  _brushes(c, W, H){
    if (fxState.hidePlayers) return;
    const sx = W / DW, sy = H / DH;
    for (let i = 0; i < this.players; i++){
      const p = pose.players[i];
      if (!p || !p.present) continue;
      const hands = pose.mouse.active ? [p.hands.right] : [p.hands.left, p.hands.right];
      for (const h of hands){
        if (!h) continue;
        const ri = regionAt(this.page.pic, h.x * DW, h.y * DH), s = this.page.regions[ri];
        if (!s || s.r.fixed || s.flood >= 0) continue;
        c.save();
        c.fillStyle = alpha(s.r.col, 0.45); c.strokeStyle = alpha(PAPER, 0.85); c.lineWidth = Math.max(2, 4 * sy);
        c.beginPath(); c.ellipse(h.x * W, h.y * H, BRUSH * sx, BRUSH * sy, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.restore();
      }
    }
  }
  /* the gallery: every picture coloured in, framed, in a row (two rows for many); the gift picture if there were none */
  _gallery(c){
    const list = this.gallery.length ? this.gallery.slice(-6) : [this.page.id], n = list.length, f = this.fin, t = f.t - GALLERY_AT;
    c.fillStyle = color('sky.low'); c.fillRect(0, 0, DW, DH);
    const rows = n > 3 ? 2 : 1, per = Math.ceil(n / rows), gap = 60;
    const w = Math.min((DW - gap * (per + 1)) / per, (DH * 0.72 - gap * (rows - 1)) / rows * DW / DH), h = w * DH / DW;
    const y0 = DH * 0.56 - (rows * h + (rows - 1) * gap) / 2;
    list.forEach((id, k) => {
      const row = Math.floor(k / per), col = k % per, inRow = row === rows - 1 ? n - per * row : per;
      const x = (DW - (inRow * w + (inRow - 1) * gap)) / 2 + col * (w + gap), y = y0 + row * (h + gap);
      const pop = ease((t - k * 0.18) / 0.5); if (pop <= 0) return;
      c.save();
      c.translate(x + w / 2, y + h / 2); c.rotate((k % 2 ? 1 : -1) * 0.025); c.scale(pop, pop); c.translate(-w / 2, -h / 2);
      c.shadowColor = alpha(INK, 0.3); c.shadowBlur = 24; c.shadowOffsetY = 8;
      c.fillStyle = color(PAPER); c.fillRect(-18, -18, w + 36, h + 36);
      c.shadowBlur = 0; c.shadowOffsetY = 0; c.shadowColor = 'transparent';
      c.beginPath(); c.rect(0, 0, w, h); c.clip();
      c.scale(w / DW, h / DH);
      drawPage(c, id === this.page.id && !this.gallery.includes(id) ? this.page : finishedPage(id), ALIVE + t);
      c.restore();
    });
  }

  /* ---- what the shell asks ---- */
  _words(){
    let text, icon;
    if (this.fin && this.fin.gal){ text = 'Our pictures!'; icon = 'sparkles'; }
    else if (this.phase === 'alive' || this.phase === 'turn'){ text = `Look - ${this.page && this.phase === 'alive' ? this.page.pic.say : 'a new one'}!`; icon = this.phase === 'alive' ? this.page.pic.icon : 'paintbrush'; }
    else { text = this.done ? 'Paint it in!' : 'Paint the picture!'; icon = 'paintbrush'; }
    if (text !== this.sayText){ this.sayText = text; this.sayAt = this.t; }
    return { icon, text, t: this.t - this.sayAt };
  }
  card(){ return this.t < 8 ? 'scrub' : null; }
  howTo(){ return { move: 'scrub', text: 'Paint with your arms!', icon: 'paintbrush' }; }
  /* the music stays low (a calm game, 0104) and winds down in the last ten seconds */
  get mood(){ const left = ROUND - this.t; return left < 10 ? 0.15 * Math.max(0.15, left / 10) : 0.15; }
  /* no goal bar and no numbers per child: the badge is the team's pictures; the clock stays soft (no red, no pops: 0104) */
  hud(){ return { score: this.score, showLives: false, hideScore: true, softClock: true, words: this._words(), badge: { icon: 'paintbrush', value: this.done }, moment: this.moment.spec }; }
  pausable(){ return false; }
  tally(){
    const rows = [];
    for (let i = 0; i < this.players; i++){
      if (!this.score[i] && !pose.players[i].present) continue;
      rows.push({ label: `Player ${i + 1}`, value: 0, color: PLAYER_COLORS[i], quiet: true });
    }
    return rows;
  }
  teamTotal(){ return this.done; }
  /* nobody beats anybody */
  winner(){
    const played = this.score.slice(0, this.players).map((s, i) => i).filter(i => this.score[i] > 0 || pose.players[i].present);
    return played.length < 2 ? null : -1;
  }
  summary(n = 1){
    const w = n > 1 ? 'Together you coloured in' : 'You coloured in';
    return this.done ? `${w} ${this.done} ${this.done === 1 ? 'picture' : 'pictures'}!` : 'Lovely painting!';
  }
  value(){ return this.done; }
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* a finished page (every space filled in), for the gallery and the cover; made once per picture */
const FINISHED = new Map();
export function finishedPage(id){
  if (!FINISHED.has(id)){ const p = new Page(id, { canvases: false }); for (const s of p.regions) if (!s.r.fixed){ s.flood = 1; } FINISHED.set(id, p); }
  return FINISHED.get(id);
}

/* Draw a page in design pixels (the caller has scaled the canvas to the screen): each space clipped to its outline (paper, its strokes, its smooth
   fill as it fills in, a soft shade inside its edge), then the ink lines on top. aliveT >= 0: the picture is coming alive, its groups move. */
export function drawPage(c, page, aliveT = -1){
  const pic = page.pic, tf = (r) => (aliveT >= 0 && r.group && pic.alive ? pic.alive(aliveT, r.group) : null);
  page.regions.forEach((s, idx) => {
    const r = s.r, t = tf(r);
    c.save();
    if (t) groupTransform(c, t, t.each ? s.box : null);
    regionPath(c, r);
    /* the ink line first, twice as wide: the space's own fill covers its inner half (and any edges of its shapes that lie inside it), so the line
       is one clean outline round the whole space, and the paint meets it exactly (a later space covers an earlier one's line, as it should) */
    if (idx > 0){ c.strokeStyle = color(INK); c.lineJoin = 'round'; c.lineWidth = 18; c.stroke(); }
    c.save(); c.clip();
    if (r.fixed || s.flood >= 1){ c.fillStyle = color(r.col); c.fill(); }
    else {
      c.fillStyle = color(PAPER); c.fill();
      if (s.ink) c.drawImage(s.ink.cv, s.box[0], s.box[1], s.box[2] - s.box[0], s.box[3] - s.box[1]);
      if (s.flood > 0){ c.globalAlpha = ease(s.flood); c.fillStyle = color(r.col); c.fill(); c.globalAlpha = 1; }
    }
    /* the 2D kit's shade by rule (0041): a soft deeper band just inside the edge, on everything but the background */
    if (idx > 0 && (r.fixed || s.flood > 0)){ c.globalAlpha = r.fixed ? 0.22 : 0.22 * ease(s.flood); c.strokeStyle = color(r.col, 'shade'); c.lineWidth = 34; c.stroke(); c.globalAlpha = 1; }
    c.restore();
    c.restore();
  });
  /* the details (an eye, a smile, window bars) */
  c.save();
  c.strokeStyle = color(INK); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 8;
  for (const d of pic.lines || []){
    const t = aliveT >= 0 && d.group && pic.alive ? pic.alive(aliveT, d.group) : null;
    c.save(); if (t) groupTransform(c, t, null); detailPath(c, d, color(INK)); c.restore();
  }
  c.restore();
}

/* the cover (ui/covers.js): the butterfly, half coloured in, with brush strokes still wet; drawn to fill W x H */
export function coverArt(c, W, H){
  const p = new Page('butterfly', { canvases: false });
  for (const s of p.regions) if (['sky', 'grass', 'wing-ul', 'wing-ll', 'body', 'petals-l', 'middle-l', 'spot-l', 'sun'].includes(s.r.id)) s.flood = 1;
  c.save();
  c.fillStyle = color(PAPER); c.fillRect(0, 0, W, H);
  const k = Math.max(W / DW, H / DH);
  c.translate((W - DW * k) / 2, (H - DH * k) / 2); c.scale(k, k);
  drawPage(c, p);
  /* wet strokes going across the right wing and the right flower, inside their lines */
  c.lineCap = 'round';
  for (const [id, pts] of [['wing-ur', [[1030, 500], [1110, 530], [1210, 515]]], ['petals-r', [[1540, 690], [1660, 770]]]]){
    const s = p.regions.find(q => q.r.id === id);
    c.save(); regionPath(c, s.r); c.clip();
    c.strokeStyle = color(s.r.col); c.lineWidth = BRUSH * 2;
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.restore();
  }
  c.restore();
}
export { PICTURES };
