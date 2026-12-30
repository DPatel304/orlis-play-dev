/* The loading screen and How to play: a window on the game (decision 0230; the owner, 2026-12-23: "Window on the game looks great!", "This transition looks great! Build it").

   Home's own land stays behind. The picked tile grows into a big window (ui/launch.js draws that part on the page), the game plays itself in it with pretend players (ui/preview.js) while Cubo
   does the move beside it, and then the window grows until it is the game: it lands exactly on the round's first picture, so nothing moves or changes at Ready, Set, GO!.
   One function draws all of it, on the page while the game loads and on the game's canvas after, so the two are the same picture.

     drawWindow(c, W, H, s)   s: { land, cover, tile: { rect, pic } | null, grow 0..1, zoom 0..1, t (Cubo's clock), cubo: { x, base, h } (Home's own, in screen pixels), dress, name, players, how: { move, text, quiet (said, not written: 0293), at (seconds since the line began), side } from lineAt, live, liveA, still, stillA, calm, join, soft (hands up to play, 0285: the places, and the soft picture behind them) }
     loadPictures(g, big)     -> { land, cover, tile }, filled in as the pictures arrive (all of them are Home's own, already here)
     class WindowShow         the shell's side of a round's start: the preview, then the fresh round's first picture */
import { cuboFigure, helloWave } from './avatar-art.js';
import { cardFit, showMove } from './teach-cubo.js';
import { artImage, coverPics, generatedArt } from './covers.js';
import { homeTheme } from './home-theme.js';
import { seasonCanvas } from './home-season.js';
import { orlisBackdrop } from './backdrop.js';
import { color as pal, alpha as palAlpha } from '../games/assets/palette.js';
import { START, linesOf, stepAt, drawStartWorld } from '../games/round-start.js';
import { frameAt } from '../games/figure.js';
import { FONT } from '../games/results-stage.js';

/* the 1920 x 1080 picture: the window's widest and tallest (it has the screen's own shape), its middle, and what stands round it */
const BOX = { w: 1260, h: 709, right: 1866, cy: 549, r: 33, edge: 10 };
const NAME = { y: 75, s: 93 }, LINE = { y: 975, s: 60 }, WHO = { under: 46, s: 33 };
/* where Cubo stands in his box on Home (w x h). On the loading screen he starts from there and grows into his place beside the window, big enough to teach from (0293) */
export const cuboSpot = (w, h) => ({ x: w / 2, base: h * 0.95, h: Math.min(w, h) * 0.86 });
const CUBO = { x: 300, base: 860, h: 500 };
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k, smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const glide = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };      /* the zooms' curve */

/* the screen's frame: the 1920 x 1080 picture's scale and corner; and the window's own rectangle in it, in screen pixels */
const frameOf = (W, H) => { const k = Math.min(W / 1920, H / 1080); return { k, ox: (W - 1920 * k) / 2, oy: (H - 1080 * k) / 2 }; };
export function windowRect(W, H){
  const { k, ox, oy } = frameOf(W, H), w = Math.min(BOX.w * k, BOX.h * k * W / H), h = w * H / W;
  return { x: ox + BOX.right * k - w, y: oy + BOX.cy * k - h / 2, w, h, r: BOX.r * k };
}
/* a picture filling a box, cut where it is too long */
function fill(c, pic, r){
  const pw = pic.naturalWidth || pic.width, ph = pic.naturalHeight || pic.height; if (!pw || !ph) return;
  const k = Math.max(r.w / pw, r.h / ph); c.drawImage(pic, r.x + (r.w - pw * k) / 2, r.y + (r.h - ph * k) / 2, pw * k, ph * k);
}
const box = (c, r, by = 0) => { c.beginPath(); if (c.roundRect) c.roundRect(r.x - by, r.y - by, r.w + 2 * by, r.h + 2 * by, r.r + by); else c.rect(r.x - by, r.y - by, r.w + 2 * by, r.h + 2 * by); };

/* one plain line of words, white with the ink edge the name tags have (it reads over any picture), made smaller if it is too long */
export function plainLine(c, text, x, y, size, maxW){
  c.save(); c.font = `800 ${size}px ${FONT}`;
  const w = c.measureText(text).width; if (w > maxW) size = Math.floor(size * maxW / w);
  c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.04;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, x, y);
  c.shadowColor = 'transparent'; c.fillStyle = pal('earth.snow'); c.fillText(text, x, y);
  c.restore();
}
/* words in a white pill with a soft shadow: how many play */
function pill(c, text, x, y, size){
  c.save(); c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + size * 1.5, h = size * 1.7;
  c.shadowColor = palAlpha('shade.ink', 0.18); c.shadowBlur = size * 0.5; c.shadowOffsetY = size * 0.14;
  c.fillStyle = pal('earth.snow'); box(c, { x: x - w / 2, y: y - h / 2, w, h, r: h / 2 }); c.fill();
  c.shadowColor = 'transparent'; c.fillStyle = pal('shade.ink'); c.fillText(text, x, y + size * 0.04);
  c.restore();
}

export function drawWindow(c, W, H, s){
  const { k, ox, oy } = frameOf(W, H), grow = glide(s.grow ?? 1), zoom = glide(s.zoom || 0), win = windowRect(W, H), from = s.tile && s.tile.rect, how = s.how || {}, home = s.cubo ? { x: (s.cubo.x - ox) / k, base: (s.cubo.base - oy) / k, h: s.cubo.h / k } : CUBO;
  const cb = { x: mix(home.x, CUBO.x, grow), base: mix(home.base, CUBO.base, grow), h: mix(home.h, CUBO.h, grow) };
  const words = smooth((grow - 0.6) / 0.4) * (1 - smooth(zoom * 8)), asked = s.join ? s.join.asked : 0, move = asked ? null : how.move;
  /* Home's land, and what stands on it */
  c.save(); c.globalAlpha = smooth(grow * 3); if (s.land) c.drawImage(s.land, 0, 0, W, H); c.restore();
  c.save(); c.translate(ox, oy); c.scale(k, k);
  c.save(); c.globalAlpha = s.cubo ? 1 : smooth(grow * 3);
  const t = s.calm ? 0 : s.t || 0;
  const [side, up] = cardFit(move) || [0, 0];
  try { move ? showMove(c, cb.x + side * 0.6 * cb.h, cb.base + Math.min(0, up) * cb.h, cb.h, move, s.calm ? 0.6 : how.quiet ? how.at : t, { ...s.dress, side: how.side, hold: how.quiet }) : cuboFigure(c, cb.x, cb.base, cb.h, helloWave(t), t, frameAt('wave', t).face, s.dress); } catch { /* (a drawing problem never stops the start) */ }
  c.restore();
  const mid = (win.x + win.w / 2 - ox) / k;
  c.globalAlpha = words;
  plainLine(c, s.name || '', mid, NAME.y, NAME.s, BOX.w);
  c.globalAlpha = words * (1 - asked);
  if (s.players) pill(c, s.players, cb.x, cb.base + WHO.under, WHO.s);
  if (how.text && !how.quiet){ c.globalAlpha *= clamp(s.lineA ?? 1); plainLine(c, how.text, mid, LINE.y, LINE.s, BOX.w); }
  c.restore();
  /* the window: from the tile to its place, and from there to the whole screen */
  const a = from || { x: win.x + win.w * 0.06, y: win.y + win.h * 0.06, w: win.w * 0.88, h: win.h * 0.88, r: win.r }, r = {};
  for (const n of 'xywhr') r[n] = zoom > 0 ? mix(win[n], n === 'w' ? W : n === 'h' ? H : 0, zoom) : mix(a[n], win[n], grow);
  c.save(); if (!from) c.globalAlpha = smooth(grow * 3);
  const edge = BOX.edge * k * (zoom > 0 ? 1 - zoom : grow);
  if (zoom < 1){ c.save(); c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = 50 * k; c.shadowOffsetY = 18 * k; c.fillStyle = pal('earth.snow'); box(c, r, edge); c.fill(); c.restore(); }
  box(c, r); c.clip();
  const layer = (pic, al) => { if (pic && al > 0.002){ c.save(); c.globalAlpha *= al; fill(c, pic, r); c.restore(); } };
  layer(s.cover, 1);
  if (from) layer(s.tile.pic, 1 - smooth(grow * 2.2));
  layer(s.live, smooth(s.liveA || 0)); layer(s.soft, asked); layer(s.still, smooth(s.stillA || 0));
  if (s.join){ c.translate(r.x, r.y); s.join.draw(c, r.w, r.h); }
  c.restore();
}

export function loadPictures(g, tileRect, onPic = () => {}){
  const season = homeTheme(), out = { land: season && seasonCanvas(season, 1920, 1080, 'saturate(1.25) brightness(1.04)') || orlisBackdrop({ w: 1920, h: 1080 }), cover: null, tile: null };
  const pics = g && coverPics(g.id), got = (n) => (im) => { if (im){ out[n] = im; onPic(n); } };
  if (!g) return out;
  try { out.cover = generatedArt(); } catch { /* (no canvas in the tests' little DOM) */ }
  artImage(g.id).then(got('cover'), () => {});
  if (pics && tileRect){ const im = new Image(); im.onload = () => got('tile')(im); im.src = tileRect.w > tileRect.h * 1.1 && pics.big || pics.square; }
  return out;
}

/* ---------- the shell's side ---------- */
/* a canvas that is painted again only when asked */
function painter(scale){
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  return (W, H, draw) => {
    const w = Math.max(2, Math.round(W * scale)), h = Math.max(2, Math.round(H * scale)); if (cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
    c.setTransform(w / W, 0, 0, h / H, 0, 0); c.clearRect(0, 0, W, H); draw(c, W, H); return cv;
  };
}
/* start: the StartRun. art: the page's pictures and Cubo's clock (launch.takeCover()). preview: ui/preview.js's, or null (the cover stays in the window). fresh(): makes the round that will be
   played, in place of the one the preview used, and returns it: only one of the two is ever there. */
export class WindowShow {
  constructor({ start, art, preview = null, fresh }){
    this.start = start; this.art = art || {}; this.preview = preview; this.fresh = fresh; this.shown = 0; this.live = null; this.soft = null; this.still = null;
    this.paintLive = painter((BOX.w + 8) / 1920); this.paintSoft = painter((BOX.w + 8) / 1920); this.paintStill = painter(1);
  }
  step(dt, W, H){
    const { start } = this, steps = start.hw && linesOf(start.hw), at = steps ? stepAt(start.t, steps) : 0;
    this.cue = steps?.length > 1 ? steps[at].move : null;
    /* (while players join, the game stands still behind them) */
    this.asking = start.t >= (start.waitAt ?? Infinity) && (!this.preview || this.shown > 0.4);
    if (this.preview && start.t < start.times.still && !this.asking){ if (this.preview.step(dt, W, H, this.cue, at)) this.shown += dt; }
    if (!this.world && start.t >= start.times.still){ this.preview = null; this.world = this.fresh(); }
    if (this.world){ try { this.world.startStep && this.world.startStep(dt, W, H); } catch { /* (a world that cannot drift just stands) */ } }      /* (the children take their places in it) */
  }
  /* true when it has drawn the screen; false once the window is the whole screen (the shell draws the game itself) */
  draw(c, W, H, env){
    const { start, art } = this, T = start.times, zoom = clamp((start.t - T.zoom) / START.winZoom);
    if (zoom >= 1) return false;
    if (this.preview && this.shown > 0 && !this.soft) this.live = this.paintLive(W, H, (cc) => this.preview.draw(cc, W, H));
    if (this.asking && !this.soft){ const backdrop = this.live || art.cover; this.soft = this.paintSoft(W, H, (cc) => drawStartWorld(cc, W, H, 1, { backdrop, light: true })); }
    if (this.world && !(this.still && zoom > 0)) this.still = this.paintStill(W, H, (cc) => this.world.draw(cc, W, H));
    drawWindow(c, W, H, { ...art, zoom, t: (art.t || 0) + start.age, name: env.name, players: env.players, join: env.join, soft: this.soft, how: env.step, calm: env.calm, lineA: (start.t - START.lineAt) / 0.35,
      live: this.live, liveA: this.shown / 0.4, still: this.still, stillA: (start.t - T.still) / 0.4 });
    return true;
  }
}
