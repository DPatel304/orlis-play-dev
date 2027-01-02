/* The shared HUD (decision 0034, plan package U3): one set of pieces, drawn one way, in the Orlis UI kit's look (paper, one ink border,
   one soft shadow, Outfit, painted icons). A game never places or sizes anything: it answers hud() with what it wants in each dock and
   the shell (drawShellHud) lays the pieces out on the grid (grid.js), draws them, dims the quiet ones and bounces the changing ones.

   Fixed anchors (the same place in every game; a game may give one back, never move it):
     clock (16,0,4,1, top right, no pill)   hint words (6,0,8,1, top middle; they ease away after the start)   move card (1,4,3,3; 0159)
   Docks (a game chooses what goes in; each has a cap):
     goal    (19,3,1,5)   one plain bar on the right side, standing up (0162)    hud().goal    0..1, or { fill, journey }
     corner  (1,0,6,4)    score pills (2 to a row), then chips and bars         hud().corner  [{ icon, value } | { icon, fill, color }]
     top     (13,1,7,3)   up to three badges (ending under the clock, col 19), or one portrait with a notice    hud().top     { badges: [{ icon, value, cells? }] } | { portrait, pose, notice }
     left    (0,4,1,3)    one tall meter                                         hud().left    { icon, fill, color }
     right   (19,3,1,5)   one tall meter, in the goal bar's spot (18,3,1,5 beside it when a game has both; 19,4,1,3 with a left meter, to match it)   hud().right   { icon, fill, color }
     bottom  (5,10,10,1)  one wide bar, or the players' faces                    hud().bottom  { icon, fill, color } | { faces: true }
     badge   (14,9,5,1)   one badge, as wide as its contents                    hud().badge   { icon, value, bump }
   Also: hud().score (per player; the shell draws the pills), scoreStyle ('face' | 'big' | 'faces'), hideScore, hideClock, nightClock (white numbers, for a dark sky), words { icon, text, t, until }.
   With two or more players the pills are always faces only, whatever scoreStyle says (0088): the numbers come at the end, on the results stage. A child playing alone keeps theirs.
   scoreText (optional, per player): the words to print on a pill instead of the number (Rocket Race: miles with commas, 238,900); score stays the number, and a pill with
   text does not bounce when it changes (an odometer that counts all the time would bounce all the time). A pill that is too wide for its place sets its number smaller.
   Six piece types only: score pill, chip, bar, meter, badge, portrait-with-notice. Icons are painted library icons (assets/icons.js) named by id.
   Dock pieces dim to 70% after 3 s without a change and come back when they change; anchors and the players' faces never dim. */
import { slot, block, gridOf, SLOTS } from './grid.js';
import { drawLog } from '../toolbox/draw-log.js';
import { newCanvas } from '../toolbox/draw-cache.js';
import { portrait, paintedLight } from '../toolbox/avatar-art.js';
import { assets } from './assets/index.js';
import { color as pal, alpha as palAlpha } from './assets/palette.js';
import { clockStyle } from './round-end.js';
import { iconOf, splitHint } from './assets/legacy-emoji.js';
export const hud = { quiet: false };

/* Outfit (decision 0045): the font for everything you read or press, the HUD included; the games' own painted lettering keeps its own fonts */
const FONT = 'Outfit, ui-rounded, "Segoe UI", system-ui, sans-serif';
try { if (typeof document !== 'undefined' && document.fonts) document.fonts.load('700 40px Outfit'); } catch (e){}
const INK = () => pal('shade.ink'), PAPER = () => pal('shade.card'), TRACK = () => pal('shade.line');
const SHADE = () => palAlpha('shade.shadow', 0.18);

/* the words as they are said: no pictures */
export const spoken = (text) => String(text).replace(/[^\p{L}\p{N}\s'’!?.,…-]/gu, '').replace(/\s+/g, ' ').trim();
const ease = (k) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
/* the first words of a round arrive big, in the middle of the screen, then shrink and dock into their place; the shell clears this at each round's start */
hud.introText = null; hud.spoken = false; hud.speak = null;   /* (the shell sets speak: the first words of a round are said once, as the game starts) */
const INTRO = { scale: 2, hold: 2.0, travel: 0.55 };
/* how long hint words with no `until` of their own stay up once they have arrived (decision 0046): then they ease away and come back only when the text changes */
export const HINT_SECS = 4;
hud.introDone = false;   /* (the big arrival happens once per round, for the first words only; the shell's reset of introText starts it again) */

/* ---------- the kit's one piece look ---------- */

/* the colours a bar or meter may be filled with: not a player's colour, and not the arrows' orange (palette names) */
export const BAR_COLORS = { gold: pal('ui.gold'), rose: pal('ui.go'), indigo: '#5b5fc7' };
const barColor = (name) => BAR_COLORS[name] || (typeof name === 'string' && name.includes('.') ? pal(name) : BAR_COLORS.gold);

/* the cell size, to scale every piece from */
const unit = (W, H) => gridOf(W, H).C;

/* a paper piece: a flat soft shadow under it, the paper in the painted light (lit top-left, shaded bottom-right, as Cubo: the art rollout,
   2026-12-11), one ink border. bw: the border's width in pixels. */
function paper(c, x, y, w, h, r, bw, sh = bw * 1.6){
  c.fillStyle = SHADE(); c.beginPath(); c.roundRect(x, y + sh, w, h, r); c.fill();
  c.fillStyle = PAPER(); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  paintedLight(c, () => { c.beginPath(); c.roundRect(x, y, w, h, r); }, x, y, w, h, 0.55, { shine: false });
  c.strokeStyle = INK(); c.lineWidth = bw; c.beginPath(); c.roundRect(x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, r - bw / 2)); c.stroke();
}
const bounce = (bump) => 1 + 0.18 * Math.sin(Math.min(1, Math.max(0, bump)) * Math.PI);
const scaled = (c, x, y, w, h, bump) => { c.translate(x + w / 2, y + h / 2); const k = bounce(bump); c.scale(k, k); c.translate(-w / 2, -h / 2); };
/* a painted icon by id, centred. An unknown id draws nothing (the library would draw a "?" box, which has no place on a HUD). */
const iconAt = (c, id, x, y, size, o) => { if (id && assets.has(id)) assets.draw(c, id, x, y, size, o); };
export { iconOf };
const fit = (c, text, font, maxW, size) => { c.font = font(size); const w = c.measureText(text).width; return w > maxW ? Math.max(8, size * maxW / w) : size; };

/* ---------- the hint words (a fixed anchor) ---------- */

/* icon: a library icon id (or none). text: the words. t: seconds since they changed (they ease in). x, y: where, as a share of the screen. until: seconds
   after which they ease away (a hint that has done its job; with none given the words ease away HINT_SECS after they arrive, 0046). The first words of a round arrive big and dock. */
export function sayBubble(c, W, H, { icon = '', text: raw, t = 1, x = null, y = null, until = null, row = 0 }){
  if (hud.quiet || !raw) return;
  const old = splitHint(raw), text = old.text; if (!icon) icon = old.icon;   /* (a hint from an older game may still start with an emoji: it becomes the icon that says the same) */
  if (!text) return;
  const C = unit(W, H), ws = slot(W, H, 'words'), rowShift = -row * C;   /* (row 0, the top middle, since the goal bar went to the right side (0162); a game may still ask for row 1) */
  if (x === null) x = ws.cx / W; if (y === null) y = (ws.cy - rowShift) / H;   /* the words' place in the grid (a game can still nudge it) */
  const id = iconOf(icon);
  if (hud.introText === null){ hud.introText = text; hud.introDone = false; }
  const intro = text === hud.introText && !hud.introDone, arrived = INTRO.hold + INTRO.travel;   /* (intro: these are the round's first words, not yet docked for good) */
  if (text !== hud.introText || (intro && t >= arrived)) hud.introDone = true;
  if (text === hud.introText && t > 0.05 && !hud.spoken){ hud.spoken = true; if (hud.speak) hud.speak(spoken(text)); }
  /* no `until` from the game: the first words stay up HINT_SECS after they have docked, any later words HINT_SECS after they arrive */
  const gone = until == null ? (intro ? arrived : 0) + HINT_SECS : until;
  const out = isFinite(gone) ? Math.max(0, Math.min(1, (gone - t) / 0.5)) : 1;
  if (out <= 0) return;
  let k = Math.min(1, t / 0.25), scale = 0.9 + 0.1 * k, px = W * x, py = H * y;
  if (intro && t < arrived){
    const e = ease((t - INTRO.hold) / INTRO.travel), bx = W / 2, by = H * 0.42;
    scale = INTRO.scale * (0.6 + 0.4 * ease(t / 0.35)) * (1 - e) + e;
    px = bx + (px - bx) * e; py = by + (py - by) * e;
  }
  const h = C * 0.86, font = (s) => `700 ${Math.round(s)}px ${FONT}`;
  const size = fit(c, text, font, C * 6 - h * (id ? 1.5 : 0.9), C * 0.5);
  c.save(); c.font = font(size);
  const iw = id ? h * 0.78 : 0, w = c.measureText(text).width + h * 0.7 + iw + (id ? h * 0.12 : 0);
  c.globalAlpha = k * out; c.translate(px, py); c.scale(scale, scale);
  paper(c, -w / 2, -h / 2, w, h, h / 2, C * 0.05);
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = INK();
  let tx = -w / 2 + h * 0.35;
  if (id){ iconAt(c, id, tx + iw / 2, 0, h * 0.72); tx += iw + h * 0.12; }
  c.fillText(text, tx, h * 0.03);
  c.restore();
}

/* ---------- the goal bar (a dock) ---------- */

/* The goal bar (0162): a plain paper bar standing up on the right side, in the middle, that fills with gold from the bottom; full is the goal.
   No stars or icons (the owner, 2026-12-14: "plain and generic"); a game may have its own kind where it makes sense (journeyBar).
   k: how full, 0 to 1. r: its rectangle (default: the goal dock). A wide r (or x, y) still draws the old bar lying down, with its three stars. */
export function goalBar(c, W, H, k, { x = null, y = null, r = null } = {}){
  if (hud.quiet) return;
  if (x === null && y === null){ const g = r || at(W, H, 'goal'); if (g.h > g.w * 1.5) return goalRail(c, W, H, k, g); }
  const gs = r || slot(W, H, 'goal'), C = unit(W, H), h = gs.h, w = gs.w, bx = (x === null ? gs.x : W * x - w / 2), by = y === null ? gs.y : H * y - h / 2;
  const f = Math.min(1, Math.max(0, k)), th = h * 0.36, tx = bx + h * 0.4, tw = w - h * 0.8, ty = by + (h - th) / 2;
  c.save();
  paper(c, bx, by, w, h, h / 2, C * 0.05);
  c.fillStyle = TRACK(); c.beginPath(); c.roundRect(tx, ty, tw, th, th / 2); c.fill();
  if (f > 0){ c.fillStyle = pal('ui.gold'); c.beginPath(); c.roundRect(tx, ty, Math.max(th, tw * f), th, th / 2); c.fill(); }
  for (const p of [1 / 3, 2 / 3, 1]){
    const on = f >= p - 0.001, sx = tx + tw * p - (p === 1 ? h * 0.1 : 0), sy = by + h / 2, pop = on ? Math.max(0, 1 - (f - p) * 8) : 0;
    iconAt(c, 'star', sx, sy, h * (0.56 + pop * 0.25), { color: on ? pal('ui.gold') : pal('shade.line'), alpha: on ? 1 : 0.9 });
  }
  c.restore();
}

/* the goal bar standing up: paper, a track, gold from the bottom */
function goalRail(c, W, H, k, r){
  const C = unit(W, H), w = r.w, f = Math.min(1, Math.max(0, k)), th = w * 0.42, tx = r.x + (w - th) / 2, ty = r.y + w * 0.32, tl = r.h - w * 0.64, tb = ty + tl;
  c.save();
  paper(c, r.x, r.y, w, r.h, w / 2, C * 0.05);
  c.fillStyle = TRACK(); c.beginPath(); c.roundRect(tx, ty, th, tl, th / 2); c.fill();
  if (f > 0){ const fh = Math.max(th, tl * f); c.fillStyle = pal('ui.gold'); c.beginPath(); c.roundRect(tx, tb - fh, th, fh, th / 2); c.fill(); }
  c.restore();
}
/* the journey bar standing up (0162): the river runs up the bar, the finish flag at the top, the raft climbing it */
function journeyRail(c, W, H, k, r){
  const C = unit(W, H), w = r.w, f = Math.min(1, Math.max(0, k)), th = w * 0.46, tx = r.x + (w - th) / 2, ty = r.y + w * 1.0, tl = r.h - w * 1.38, lw = Math.max(1.5, C * 0.035);
  c.save();
  paper(c, r.x, r.y, w, r.h, w / 2, C * 0.05);
  c.save(); c.beginPath(); c.roundRect(tx, ty, th, tl, th / 2); c.fillStyle = pal('sea.sunlit'); c.fill(); c.clip();
  c.fillStyle = pal('sea.far'); c.globalAlpha = 0.45; c.fillRect(tx + th * 0.62, ty, th * 0.38, tl); c.globalAlpha = 1;
  c.strokeStyle = pal('earth.snow'); c.lineWidth = Math.max(1.2, th * 0.09); c.lineCap = 'round';
  for (let m = 0; m < 7; m++){ const sy = ty + tl * (m + 0.3) / 7, sx = tx + th * (m % 2 ? 0.34 : 0.66); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx - th * 0.16, sy + th * 0.35, sx, sy + th * 0.7); c.stroke(); }
  c.restore();
  c.strokeStyle = INK(); c.lineWidth = lw; c.beginPath(); c.roundRect(tx, ty, th, tl, th / 2); c.stroke();
  const fx = r.x + w / 2 - w * 0.12, fy0 = r.y + w * 0.22, fy1 = r.y + w * 0.86, fw = w * 0.34, fh = w * 0.26;
  c.beginPath(); c.moveTo(fx, fy0); c.lineTo(fx, fy1); c.stroke();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++){ c.fillStyle = (i + j) % 2 ? pal('shade.ink') : pal('earth.snow'); c.fillRect(fx + i * fw / 3, fy0 + j * fh / 2, fw / 3, fh / 2); }
  c.strokeRect(fx, fy0, fw, fh);
  const ry = ty + tl - th * 0.55 - (tl - th * 1.1) * f, rx = tx + th / 2, rw = th * 0.7, rh = th * 0.95;
  c.fillStyle = pal('thing.orange'); c.beginPath(); c.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = lw; c.stroke();
  c.fillStyle = pal('earth.path'); c.beginPath(); c.ellipse(rx, ry, rw * 0.45, rh * 0.55, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
}

/* The journey bar (White Water, 2026-12-08): the goal bar's paper and place, but a game's way to the finish instead of a score to fill. Inside, a little
   stretch of the game's own river with a finish flag at its end, and a small raft riding along it to show how far the team has come; no stars.
   k: how far, 0 to 1. kind: 'raft' (the only one so far). `hud().goal = { fill, journey: 'raft' }` asks for it. In the goal dock (0162) it stands up:
   the river runs up, the flag at the top, the raft climbing. */
export function journeyBar(c, W, H, k, { x = null, y = null, r = null, kind = 'raft' } = {}){
  if (hud.quiet) return;
  if (x === null && y === null){ const g = r || at(W, H, 'goal'); if (g.h > g.w * 1.5) return journeyRail(c, W, H, k, g); }
  const gs = r || slot(W, H, 'goal'), C = unit(W, H), h = gs.h, w = gs.w, bx = (x === null ? gs.x : W * x - w / 2), by = y === null ? gs.y : H * y - h / 2;
  const f = Math.min(1, Math.max(0, k)), th = h * 0.46, tx = bx + h * 0.38, tw = w - h * 1.05, ty = by + (h - th) / 2, lw = Math.max(1.5, C * 0.035);
  c.save();
  paper(c, bx, by, w, h, h / 2, C * 0.05);
  /* the river: water, its banks' ink line, two white ripples drifting along */
  c.save(); c.beginPath(); c.roundRect(tx, ty, tw, th, th / 2); c.fillStyle = pal('sea.sunlit'); c.fill(); c.clip();
  c.fillStyle = pal('sea.far'); c.globalAlpha = 0.45; c.fillRect(tx, ty + th * 0.62, tw, th * 0.38); c.globalAlpha = 1;
  c.strokeStyle = pal('earth.snow'); c.lineWidth = Math.max(1.2, th * 0.09); c.lineCap = 'round';
  for (let m = 0; m < 7; m++){ const sx = tx + tw * (m + 0.3) / 7, sy = ty + th * (m % 2 ? 0.34 : 0.66); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + th * 0.35, sy - th * 0.16, sx + th * 0.7, sy); c.stroke(); }
  c.restore();
  c.strokeStyle = INK(); c.lineWidth = lw; c.beginPath(); c.roundRect(tx, ty, tw, th, th / 2); c.stroke();
  /* the finish flag at the end */
  const fx = bx + w - h * 0.42, fy0 = by + h * 0.16, fy1 = by + h * 0.84, fw = h * 0.3, fh = h * 0.24;
  c.strokeStyle = INK(); c.lineWidth = lw; c.beginPath(); c.moveTo(fx - fw / 2, fy0); c.lineTo(fx - fw / 2, fy1); c.stroke();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++){ c.fillStyle = (i + j) % 2 ? pal('shade.ink') : pal('earth.snow'); c.fillRect(fx - fw / 2 + i * fw / 3, fy0 + j * fh / 2, fw / 3, fh / 2); }
  c.strokeRect(fx - fw / 2, fy0, fw, fh);
  /* the little raft: an orange ring seen from above, riding the river at k */
  const rx = tx + th * 0.55 + (tw - th * 1.1) * f, ry = ty + th / 2, rw = th * 0.95, rh = th * 0.7;
  c.fillStyle = pal('thing.orange'); c.beginPath(); c.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = lw; c.stroke();
  c.fillStyle = pal('earth.path'); c.beginPath(); c.ellipse(rx, ry, rw * 0.55, rh * 0.45, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
}

/* ---------- the standard screen: where everything lives (see UI-STANDARD.md) ---------- */

/* The shell's areas, as rectangles in pixels for a screen W by H, worked out from the grid (grid.js). A game keeps anything
   a player has to touch, catch or read out of these; the shell draws on top of them. With a hud() answer, the docks the game
   fills are added (a dock it leaves empty is its world); without one, the four always-there areas. */
export function hudZones(W, H, spec = null){
  const z = (...b) => { const r = block(W, H, ...b); return { x: r.x, y: r.y, w: r.w, h: r.h }; };
  const out = {
    top:   z(7, 0, 6, 2),         /* the hint words (and a row under them) */
    clock: z(16, 0, 4, 1),        /* the time, top right */
    score: z(0, 0, 7, 4),         /* the game's own corner: scores, chips, bars */
    card:  z(1, 7, 3, 3),         /* the move card, bottom left */
    badge: z(14, 9, 5, 1),        /* the game's one badge, bottom right */
  };
  if (spec){
    if (spec.top) out.topright = z(13, 1, 7, 3);
    if (spec.left) out.left = z(0, 4, 1, 3);
    if (spec.goal != null && spec.goal !== false) out.goal = z(...SLOTS.goal);   /* the goal bar, on the right side (0162) */
    if (spec.right) out.right = spec.goal != null && spec.goal !== false ? z(18, 3, 1, 5) : z(...SLOTS.goal);
    if (spec.bottom) out.bottom = z(5, 10, 10, 1);
    /* areas the game says it does not use (a game with no badge, a move card that has gone) are its world again */
    for (const k of spec.unused || []) delete out[k];
  }
  return out;
}
/* how low (a fraction of the height) the shell's areas along the top reach at this x (a fraction of the width): the clock, the goal bar
   and the words, and the score chips - up to the second row of them, which is as far as four players' go. A ball or a block that
   stays below it is never behind them. `gap` is the room to leave under them. */
export function clearOf(W, H, x, gap = 0.04){
  const z = hudZones(W, H), px = x * W;
  let low = 0;
  for (const k of ['top', 'clock']) if (px >= z[k].x && px <= z[k].x + z[k].w) low = Math.max(low, (z[k].y + z[k].h) / H + gap);
  if (px <= z.score.x + z.score.w) low = Math.max(low, Math.min((z.score.y + z.score.h) / H, 0.22) + gap);
  return low;
}
/* is this point (pixels) under one of the shell's areas? (for placing targets) */
export function underHud(W, H, x, y, spec = null){
  return Object.values(hudZones(W, H, spec)).some(z => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h);
}

/* The game's one badge, bottom right: a streak, lives, a combo. A paper pill with an optional painted icon and a word or number, and the
   same bounce when it changes (bump: 1 right then, back to 0). */
export function badge(c, W, H, { icon = '', value = '', bump = 0, r = null } = {}){
  if (hud.quiet || (icon === '' && value === '')) return;
  const bs = r || slot(W, H, 'badge'), C = unit(W, H), h = bs.h, font = `700 ${Math.round(h * 0.6)}px ${FONT}`, id = iconOf(icon);
  c.save(); c.font = font;
  const tw = c.measureText(String(value)).width, iw = id ? h * 0.8 : 0, w = h * 0.7 + iw + tw + (value !== '' && id ? h * 0.1 : 0);
  c.translate(bs.x + bs.w - w / 2, bs.y + h / 2); const k = bounce(bump); c.scale(k, k); c.translate(-w / 2, -h / 2);
  paper(c, 0, 0, w, h, h / 2, C * 0.045);
  c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = INK();
  if (id) iconAt(c, id, h * 0.35 + iw / 2, h / 2, h * 0.68);
  c.fillText(String(value), h * 0.35 + iw + (id ? h * 0.1 : 0), h / 2 + h * 0.03);
  c.restore();
}

/* ---------- the pieces ---------- */
export const PANEL_ROWS = 4;

/* A player's face: their avatar (portrait) on a tile in their colour, ringed in it. present: false greys it out (out of the camera's view). */
function face(c, cx, cy, s, colour, look, present = true){
  const ring = present ? colour : pal('shade.mid'), r = s * 0.24, w = s * 0.1;
  c.save();
  c.fillStyle = ring; c.beginPath(); c.roundRect(cx - s / 2 - w, cy - s / 2 - w, s + 2 * w, s + 2 * w, r + w); c.fill();
  c.strokeStyle = INK(); c.lineWidth = Math.max(1, s * 0.04); c.beginPath(); c.roundRect(cx - s / 2 - w, cy - s / 2 - w, s + 2 * w, s + 2 * w, r + w); c.stroke();
  if (!present) c.globalAlpha *= 0.55;
  if (look) portrait(c, cx, cy, s, look, 0);
  else { c.fillStyle = PAPER(); c.beginPath(); c.roundRect(cx - s / 2, cy - s / 2, s, s, r); c.fill(); }
  c.restore();
}

/* A player's score: a paper pill with their face (their colour as a ring) and the number. style: 'face' (face and number), 'big' (a big face with a
   small number on it, so four fit in one row) or 'faces' (the face only: who is playing and whether the camera sees them).
   bump: 1 right as the number goes up, easing to 0. mark: { look } (their character). Returns the pill's width. */
export function scorePill(c, x, y, h, color, n, bump = 0, mark = null, { style = 'face', present = true, bw = null, maxW = null } = {}){
  const bwid = bw || Math.max(2, h * 0.06), look = mark && mark.look ? mark.look : null;
  let size = Math.round(h * 0.6);
  const s = h * 0.62;
  c.save(); c.font = `700 ${size}px ${FONT}`;
  let tw = style === 'face' ? c.measureText(String(n)).width : 0;
  /* maxW: the room the layout gave this pill. A number that would make the pill wider than that (miles in Rocket Race: 238,900) is set smaller so it fits, to no less than 55% (the pill never grows into its neighbour) */
  if (style === 'face' && maxW && h * 1.35 + tw + h * 0.45 > maxW){ const k = Math.max(0.55, (maxW - h * 1.8) / tw); size = Math.round(size * k); c.font = `700 ${size}px ${FONT}`; tw = c.measureText(String(n)).width; }
  const font = `700 ${size}px ${FONT}`;
  const w = style === 'face' ? Math.max(h * 2.4, h * 1.35 + tw + h * 0.45) : h * 1.08;
  scaled(c, x, y, w, h, bump);
  if (style === 'face'){
    paper(c, 0, 0, w, h, h / 2, bwid);
    face(c, h * 0.62, h / 2, s, color, look, present);
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = present ? INK() : pal('shade.mid');
    c.fillText(String(n), h * 1.3 + (w - h * 1.3) / 2, h / 2 + h * 0.04);
  } else {
    paper(c, 0, 0, w, h, h / 2, bwid);
    face(c, w / 2, h / 2, s * (style === 'big' ? 1.1 : 1), color, look, present);
    if (style === 'big'){
      const q = h * 0.34, qx = w - q * 0.55, qy = h - q * 0.5; c.fillStyle = PAPER(); c.beginPath(); c.arc(qx, qy, q * 0.62, 0, 6.2832); c.fill(); c.strokeStyle = INK(); c.lineWidth = bwid * 0.8; c.stroke();
      c.font = `700 ${Math.round(q * 0.9)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText(String(n), qx, qy + q * 0.04);
    }
  }
  c.restore();
  return w;
}

/* A player's health bar (a Dodge game, decisions 0063 and 0064): where the score pill would be - their face (their colour as a ring) and a thick bar, full at the start,
   that loses a chunk with each hit (the pill shakes and flushes red for a moment). An empty bar means they are out: the face greys and the bar says "Out" in big letters.
   o: { fill: 0..1, hit: 1 to 0 (a hit just now), out }. w: the pill's width. Returns it. */
export function healthPill(c, x, y, h, w, color, o = {}, mark = null, { present = true, bw = null } = {}){
  const bwid = bw || Math.max(2, h * 0.06), look = mark && mark.look ? mark.look : null, s = h * 0.62, hit = Math.min(1, Math.max(0, o.hit || 0)), out = !!o.out;
  c.save();
  c.translate(x + Math.sin(hit * 38) * h * 0.1 * hit, y);
  paper(c, 0, 0, w, h, h / 2, bwid);
  face(c, h * 0.62, h / 2, s, color, look, present && !out);
  const th = h * 0.44, tx = h * 1.28, tw = Math.max(h, w - tx - h * 0.34), ty = (h - th) / 2, f = Math.min(1, Math.max(0, o.fill == null ? 1 : o.fill));
  c.fillStyle = TRACK(); c.beginPath(); c.roundRect(tx, ty, tw, th, th / 2); c.fill();
  if (f > 0.001 && !out){
    c.save(); c.beginPath(); c.roundRect(tx, ty, tw, th, th / 2); c.clip();
    c.fillStyle = barColor('rose'); c.beginPath(); c.roundRect(tx, ty, Math.max(th, tw * f), th, th / 2); c.fill();
    c.fillStyle = palAlpha('earth.snow', 0.28); c.fillRect(tx, ty, Math.max(th, tw * f), th * 0.34);
    c.restore();
  }
  if (out){ c.font = `800 ${Math.round(h * 0.56)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK(); c.fillText('Out', tx + tw / 2, h / 2 + h * 0.03); }
  if (hit > 0.01){ c.globalAlpha = 0.38 * hit; c.fillStyle = pal('touch.cherry'); c.beginPath(); c.roundRect(0, 0, w, h, h / 2); c.fill(); }
  c.restore();
  return w;
}

/* A chip: a painted icon and a number, for crystals, gold, lives. w: the width to fill (else as wide as its number). Returns the width. */
export function chip(c, x, y, h, { icon = '', value = '', bump = 0, w = null, bw = null } = {}){
  const font = `700 ${Math.round(h * 0.6)}px ${FONT}`, bwid = bw || Math.max(2, h * 0.05);
  c.save(); c.font = font; const width = w || h * 1.25 + c.measureText(String(value)).width + h * 0.25;
  scaled(c, x, y, width, h, bump);
  paper(c, 0, 0, width, h, h / 2, bwid);
  iconAt(c, iconOf(icon), h * 0.55, h / 2, h * 0.66);
  c.font = font; c.fillStyle = INK(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(String(value), h * 1.05, h / 2 + h * 0.04);
  c.restore();
  return width;
}

/* A bar: a painted icon and a track that fills (fill 0 to 1) in one of BAR_COLORS: XP, health, progress. */
export function statusBar(c, x, y, h, { icon = '', fill = 0, color = 'gold', w = h * 3.6, bw = null } = {}){
  const th = h * 0.38, tx = x + h * 1.0, tw = w - h * 1.3, ty = y + (h - th) / 2, bwid = bw || Math.max(2, h * 0.05);
  c.save(); paper(c, x, y, w, h, h / 2, bwid);
  iconAt(c, iconOf(icon), x + h * 0.55, y + h / 2, h * 0.66);
  c.fillStyle = TRACK(); c.beginPath(); c.roundRect(tx, ty, tw, th, th / 2); c.fill();
  const f = Math.min(1, Math.max(0, fill)); if (f > 0){ c.fillStyle = barColor(color); c.beginPath(); c.roundRect(tx, ty, Math.max(th, tw * f), th, th / 2); c.fill(); }
  c.restore();
}

/* A meter: the bar stood on its end, for a side rail. r: the rectangle in pixels. */
export function meter(c, r, { icon = '', fill = 0, color = 'gold' } = {}){
  const w = r.w, th = w * 0.4, tx = r.x + (w - th) / 2, ty = r.y + w * 1.15, tb = r.y + r.h - w * 0.35, tl = tb - ty, bwid = Math.max(2, w * 0.06);
  c.save(); paper(c, r.x, r.y, w, r.h, w / 2, bwid);
  iconAt(c, iconOf(icon), r.x + w / 2, r.y + w * 0.62, w * 0.62);
  c.fillStyle = TRACK(); c.beginPath(); c.roundRect(tx, ty, th, tl, th / 2); c.fill();
  const f = Math.min(1, Math.max(0, fill)); if (f > 0){ const fh = Math.max(th, tl * f); c.fillStyle = barColor(color); c.beginPath(); c.roundRect(tx, tb - fh, th, fh, th / 2); c.fill(); }
  c.restore();
}

/* A portrait with a notice: a character on a paper card; big (3 x 3) with a short notice while it talks, small (2 x 2) when quiet. */
export function noticePortrait(c, r, { portrait: id = 'cubo', pose = 'wave', t = 0, notice = '', face: f = null } = {}, { C = r.h } = {}){
  const bwid = Math.max(2, C * 0.06);
  c.save(); paper(c, r.x, r.y, r.w, r.h, r.w * 0.2, bwid);
  c.beginPath(); c.roundRect(r.x + bwid, r.y + bwid, r.w - 2 * bwid, r.h - 2 * bwid, r.w * 0.2 - bwid); c.clip();
  assets.draw(c, id, r.x + r.w / 2, r.y + r.h * 0.56, r.h * 0.96, { pose, t, face: f });
  c.restore();
}
function noticePill(c, r, text){
  const h = r.h, C = h, font = (s) => `700 ${Math.round(s)}px ${FONT}`;
  const size = fit(c, text, font, r.w - h * 0.7, h * 0.46);
  c.save(); paper(c, r.x, r.y, r.w, r.h, h / 2, C * 0.05); c.font = font(size); c.fillStyle = INK(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, r.x + h * 0.35, r.y + h / 2 + h * 0.03); c.restore();
}

/* The clock (0046): a thin sun-coloured ring that empties as the time runs out, and the numbers, top right, ending at the right margin. No pill: a soft white
   glow behind them lets them read on any background (an anchor: it never dims). */
const clockArt = { cv: null, key: '' }, fontsIn = () => typeof document === 'undefined' || document.fonts?.status;
export function clockPill(c, W, H, secsLeft, total = 0, soft = false, night = false){
  const cs = slot(W, H, 'clock'), t = Math.max(0, Math.ceil(secsLeft));
  const text = t >= 60 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : String(t);
  /* (soft: a calm game's clock, 0104: it never grows, turns red or pops) */
  const h = cs.h, font = `700 ${Math.round(h * 0.62)}px ${FONT}`, st = soft ? { last: false, scale: 1, pop: 0, red: false } : clockStyle(secsLeft);
  c.save();
  /* the last ten seconds (0087): bigger, red and popping each second; it grows about its top right corner, so it stays inside the right margin */
  if (st.scale !== 1){ const ax = cs.x + cs.w, ay = cs.cy - h * 0.5;   /* (about its top right corner: it grows down and left, never off the screen) */ c.translate(ax, ay); c.scale(st.scale, st.scale); c.translate(-ax, -ay); }
  c.font = font;
  const edge = cs.x + cs.w, right = st.last ? edge - h * 0.34 : edge, tw = c.measureText(text).width, rr = h * 0.27, rx = right - tw - h * 0.3 - rr, ry = cs.cy, k = total > 0 ? Math.min(1, Math.max(0, secsLeft / total)) : 1;
  /* the last ten seconds: a soft white backing under the ring and the numbers (owner, 2026-12-04), so the grown red clock reads over a balloon, a cloud or a bright sky alike */
  if (st.last){
    const bx = rx - rr - h * 0.42, bw = edge + h * 0.08 - bx;      /* (as much room right of the number as left of the ring; it stops at the right margin: the clock grows about its top right corner, so nothing of it leaves the screen) */
    c.save(); c.shadowColor = palAlpha('earth.snow', 0.5); c.shadowBlur = h * 0.3; c.fillStyle = palAlpha('earth.snow', 0.55);
    c.beginPath(); c.roundRect(bx, cs.cy - h * 0.5, bw, h * 1.0, h * 0.5); c.fill(); c.restore();
  }
  /* (night: a game played on a dark sky, hud().nightClock - the numbers are white on a dark glow, as dark ink on a white glow is lost there; the last ten seconds are the same either way) */
  const dark = night && !st.last;
  const face = (c) => {
    c.shadowColor = dark ? palAlpha('shade.ink', 0.8) : palAlpha('earth.snow', 0.9);   /* (white, soft; dark, soft at night) */ c.shadowBlur = h * (st.last ? 0.4 : 0.25);
    c.lineWidth = h * 0.11; c.lineCap = 'round'; c.strokeStyle = dark ? palAlpha('earth.snow', 0.35) : TRACK(); c.beginPath(); c.arc(rx, ry, rr, 0, 6.2832); c.stroke();
    if (k > 0.001){ c.strokeStyle = st.red ? pal('touch.cherry') : pal('ui.gold'); c.beginPath(); c.arc(rx, ry, rr, -Math.PI / 2, -Math.PI / 2 + k * 6.2832); c.stroke(); }
    c.font = font; c.textAlign = 'right'; c.textBaseline = 'middle';
    /* (a white edge round the red numbers, so they read on a dark sky and a bright one) */
    if (st.last){ c.lineJoin = 'round'; c.lineWidth = h * 0.12; c.strokeStyle = pal('earth.snow'); c.strokeText(text, right, cs.cy + h * 0.04); }
    c.fillStyle = st.red ? pal('touch.cherry', 'shade') : dark ? pal('earth.snow') : INK();
    c.fillText(text, right, cs.cy + h * 0.04);
  };
  /* its soft glow is a blur, the slowest thing there is to draw: painted when the numbers or the ring move on (by a third of a pixel), and laid down in between */
  const m = st.last || !c.drawImage ? null : c.getTransform?.(), step = m && Math.round(k * 19 * rr * m.a);
  if (m && !m.b && !m.c && (clockArt.cv ||= newCanvas(1, 1))){
    const { cv } = clockArt, x0 = Math.floor((rx - rr - h * 0.5) * m.a + m.e), y0 = Math.floor((ry - h) * m.d + m.f), w = Math.ceil((right + h * 0.5) * m.a + m.e) - x0, hh = Math.ceil(h * 2 * m.d) + 1;
    const key = [text, step, dark, w, hh, x0, y0, m.a, m.e, m.f, fontsIn()].join();
    if (clockArt.key !== key){
      const g = cv.getContext('2d'); clockArt.key = key; cv.width = w; cv.height = hh;      /* (which clears it) */
      g.setTransform(m.a, 0, 0, m.d, m.e - x0, m.f - y0); face(g);
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, x0, y0);
  } else face(c);
  c.restore();
}

/* ---------- the docks: where each piece goes, and how much a dock holds ---------- */

/* the dock cells: [column, row, columns wide, rows tall] (the fixed anchors are in grid.js SLOTS too) */
export const DOCKS = {
  clock: SLOTS.clock, goal: SLOTS.goal, words: SLOTS.words, card: SLOTS.card,
  corner: [1, 0, 6, 4], top: [13, 1, 7, 3],   /* (the top dock starts a row down: the clock is above it) */
  left: [0, 4, 1, 3], right: SLOTS.goal, beside: [18, 3, 1, 5], pair: [19, 4, 1, 3], bottom: [5, 10, 10, 1], badge: SLOTS.badge,
};
/* what each dock holds, at most */
export const CAPS = { scores: 4, cornerRows: PANEL_ROWS, badges: 3, rail: 1, bottom: 1, badge: 1, goal: 1 };

/* one piece's rectangle in a dock, in pixels, with a little room round it so neighbours never touch */
function at(W, H, dock, dc = 0, dr = 0, cs = null, rs = null){
  const d = DOCKS[dock], b = block(W, H, d[0] + dc, d[1] + dr, cs == null ? d[2] : cs, rs == null ? d[3] : rs), p = unit(W, H) * 0.07;
  return { x: b.x + p, y: b.y + p, w: b.w - 2 * p, h: b.h - 2 * p };
}

/* Are per-player score numbers drawn in play? Only for a child playing alone: with company the pills are faces only (decision 0088). */
export const numbersShown = (players) => players <= 1;

/* Everything the game asked for, laid out: a list of pieces { key, kind, rect, ... }, in the order they are drawn. A piece a game does not ask for is
   not here (its cells are the game's world), and what goes beyond a dock's cap is dropped. Pure: no canvas. env: { players: [ids], now } */
export function layoutDocks(W, H, spec, env = {}){
  const out = [], s = spec || {}, ids = (env.players || []).slice(0, CAPS.scores);
  /* No per-player numbers while two or more children play (0088: nobody finds out who is winning until the results); a child playing alone still sees theirs. The faces stay. */
  const asked = s.scoreStyle || 'face', style = numbersShown(ids.length) ? asked : 'faces', showScores = !s.hideScore || asked === 'faces';
  if (!s.hideClock) out.push({ key: 'clock', kind: 'clock', anchor: true });
  let scoreRows = 0;
  if (showScores && ids.length){
    const per = style === 'big' || style === 'faces' ? 4 : 2, cw = style === 'face' ? 3 : 1.5;
    ids.forEach((id, k) => { const row = Math.floor(k / per); scoreRows = Math.max(scoreRows, row + 1);
      out.push({ key: 'p' + id, kind: 'score', player: id, value: (s.score || [])[id], text: (s.scoreText || [])[id], style, rect: at(W, H, 'corner', (k % per) * cw, row, cw, 1) }); });
    if (style !== 'face') scoreRows = 1;
  }
  /* a Dodge game's health bars, where the score pills would be: a row each for one or two players (a long bar), two to a row for three or four */
  if (s.health && ids.length){
    const per = ids.length <= 2 ? 1 : 2, cw = per === 1 ? 5 : 3;
    ids.forEach((id, k) => { const row = Math.floor(k / per); scoreRows = Math.max(scoreRows, row + 1);
      out.push({ key: 'h' + id, kind: 'health', player: id, ...(s.health[id] || { fill: 1, out: false }), rect: at(W, H, 'corner', (k % per) * cw, row, cw, 1) }); });
  }
  const rows = (s.corner || s.panel || []); let row = scoreRows, k = 0;
  for (const r of rows){
    if (row >= CAPS.cornerRows) break;
    if (r.fill !== undefined){ if (k % 2){ row++; k = 0; } if (row >= CAPS.cornerRows) break; out.push({ key: 'c' + out.length, kind: 'bar', ...r, rect: at(W, H, 'corner', 0, row, 6, 1) }); row++; k = 0; }
    else { out.push({ key: 'c' + out.length, kind: 'chip', ...r, rect: at(W, H, 'corner', (k % 2) * 3, row, 3, 1) }); k++; if (k === 2){ row++; k = 0; } }
  }
  if (s.goal != null && s.goal !== false) out.push({ key: 'goal', kind: 'goal', fill: typeof s.goal === 'object' ? s.goal.fill : s.goal, journey: typeof s.goal === 'object' ? s.goal.journey || null : null, rect: at(W, H, 'goal') });
  if (s.words && s.words.text) out.push({ key: 'words', kind: 'words', anchor: true, row: 0, ...s.words });
  const t = s.top;
  if (t && t.portrait){
    const talk = !!t.notice;
    out.push({ key: 'top', kind: 'portrait', ...t, rect: talk ? at(W, H, 'top', 3, 0, 3, 3) : at(W, H, 'top', 4, 0, 2, 2) });
    if (talk) out.push({ key: 'notice', kind: 'notice', text: t.notice, rect: at(W, H, 'top', 0, 0, 3, 1) });
  } else if (t && t.badges) {
    let right = 7;                                          /* (they end where the clock and the meter do; `cells` is how wide one is) */
    t.badges.slice(0, CAPS.badges).forEach((b, i) => { const n = b.cells || 2; out.push({ key: 'tb' + i, kind: 'chip', ...b, rect: at(W, H, 'top', right -= n, 0, n, 1) }); });
  }
  for (const side of ['left', 'right']) if (s[side]) out.push({ key: side, kind: 'meter', ...s[side], rect: at(W, H, side === 'left' ? 'left' : s.goal != null && s.goal !== false ? 'beside' : s.left ? 'pair' : 'right') });   /* (a right meter stands beside a goal bar; two meters, one for each side, are the same size) */
  if (s.bottom){
    if (s.bottom.faces) ids.forEach((id, i) => out.push({ key: 'bf' + id, kind: 'face', player: id, rect: at(W, H, 'bottom', 3 + i * 1.5, 0, 1, 1) }));
    else out.push({ key: 'bottom', kind: 'bar', ...s.bottom, rect: at(W, H, 'bottom') });
  }
  if (s.badge && (s.badge.icon || s.badge.value !== undefined && s.badge.value !== '')) out.push({ key: 'badge', kind: 'badge', ...s.badge, rect: at(W, H, 'badge') });
  return out;
}

/* what each piece looked like last time, for the bounce (when a number goes up) and the dimming (3 s without a change) */
const seen = new Map();
hud.resetPieces = () => seen.clear();
export const IDLE_SECS = 3, IDLE_ALPHA = 0.7;
export function pieceState(key, sig, now, number = null){
  let p = seen.get(key);
  if (!p){ p = { sig, num: number, changed: now, bumped: -1e9 }; seen.set(key, p); }
  else if (p.sig !== sig){ if (number != null && p.num != null && number > p.num) p.bumped = now; p.sig = sig; p.num = number; p.changed = now; }
  return { bump: Math.max(0, 1 - (now - p.bumped) / 450), alpha: now - p.changed > IDLE_SECS * 1000 ? IDLE_ALPHA : 1 };
}

/* Draw the whole HUD for one frame. spec: the game's hud(). env: { players: [ids shown], colors: [by player], lookOf(i), present(i), clock: { left, total }, now, hideWords } */
export function drawShellHud(c, W, H, spec, env = {}){
  const now = env.now != null ? env.now : performance.now(), pieces = layoutDocks(W, H, spec, env), C = unit(W, H);
  /* (the layout check, tools/layout-check.mjs: where the shell's pieces are, so nothing to touch sits under them) */
  if (drawLog.on) for (const p of pieces){
    if (p.kind === 'words') continue;
    drawLog.hudPiece(p.kind === 'clock' ? 'clock' : `${p.kind} ${p.key}`, p.kind === 'clock' ? slot(W, H, 'clock') : p.rect, W, H);
  }
  c.save(); c.textBaseline = 'top';
  /* the last ten seconds: the clock grows down from the top right (0087), over the top dock's first rows; what is in the top dock steps down
     with it, so a badge never sits on the big red ring (the overnight playtest, 2026-12-14: Sky Painter's star chip) */
  const cl = !spec.hideClock && !spec.softClock && env.clock ? clockStyle(env.clock.left) : null;
  const drop = cl && cl.last ? slot(W, H, 'clock').h * (cl.scale / (1 + cl.pop) - 1) + C * 0.3 : 0;
  for (const p0 of pieces){
    const p = drop && (p0.key === 'top' || p0.key === 'notice' || /^tb\d/.test(p0.key)) ? { ...p0, rect: { ...p0.rect, y: p0.rect.y + drop } } : p0;
    if (p.kind === 'clock'){ clockPill(c, W, H, env.clock ? env.clock.left : 0, env.clock ? env.clock.total : 0, !!spec.softClock, !!spec.nightClock); continue; }
    if (p.kind === 'words'){ if (env.hideWords) continue;   /* (a big moment is up, 0092: its lettering has the upper middle, so the small bubble steps aside until it goes) */
      sayBubble(c, W, H, { icon: p.icon, text: p.text, t: p.t, until: p.until, row: p.row }); continue; }
    const sig = p.kind === 'score' ? (p.text != null ? p.text : p.value) : p.kind === 'health' ? Math.round((p.fill || 0) * 50) + ':' + (p.out ? 1 : 0) : p.kind === 'bar' || p.kind === 'meter' || p.kind === 'goal' ? Math.round((p.fill || 0) * 50) : p.kind === 'chip' || p.kind === 'badge' ? p.value : p.kind === 'portrait' || p.kind === 'notice' ? (p.notice || p.text || '') : '';
    const st = pieceState(p.key, sig, now, typeof p.value === 'number' && p.text == null ? p.value : null), bump = p.bump != null ? Math.max(p.bump, st.bump) : st.bump, r = p.rect;
    c.save(); c.globalAlpha *= p.kind === 'score' || p.kind === 'face' || p.kind === 'portrait' || p.kind === 'notice' || p.kind === 'health' ? 1 : st.alpha;   /* (the faces never dim: a faded face means the camera can't see that child, 0215) */
    switch (p.kind){
      case 'score': scorePill(c, r.x, r.y, r.h, env.colors ? env.colors[p.player] : pal('fav.sky'), p.text != null ? p.text : p.value == null ? 0 : p.value, bump, { look: env.lookOf ? env.lookOf(p.player) : null }, { style: p.style, present: env.present ? env.present(p.player) : true, maxW: r.w }); break;
      case 'health': healthPill(c, r.x, r.y, r.h, r.w, env.colors ? env.colors[p.player] : pal('fav.sky'), p, { look: env.lookOf ? env.lookOf(p.player) : null }, { present: env.present ? env.present(p.player) : true }); break;
      case 'face': scorePill(c, r.x, r.y, r.h, env.colors ? env.colors[p.player] : pal('fav.sky'), 0, 0, { look: env.lookOf ? env.lookOf(p.player) : null }, { style: 'faces', present: env.present ? env.present(p.player) : true }); break;
      case 'chip': chip(c, r.x, r.y, r.h, { icon: p.icon, value: p.value, bump, w: r.w }); break;
      case 'bar': statusBar(c, r.x, r.y, r.h, { icon: p.icon, fill: p.fill, color: p.color, w: r.w }); break;
      case 'goal': if (p.journey) journeyBar(c, W, H, p.fill, { r, kind: p.journey }); else goalBar(c, W, H, p.fill, { r }); break;
      case 'meter': meter(c, r, p); break;
      case 'portrait': noticePortrait(c, r, { ...p, t: now / 1000 }, { C }); break;
      case 'notice': noticePill(c, r, p.text); break;
      case 'badge': badge(c, W, H, { icon: p.icon, value: p.value, bump, r }); break;
    }
    c.restore();
  }
  c.restore();
  return pieces;
}
