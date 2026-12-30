/* The calmer ways into a game, as a MOCK (nothing here is in the app). Pure functions of time, so any frame can be drawn alone.
     drawFlow(c, t, A)          Option A, the whole simplified flow: Home -> the tile zooms to fill the screen -> the cover holds -> the cover itself softens and IS the How to play background
                                -> How to play A -> Ready... Set... GO! -> the blur clears into the live game. No title glide.
     drawHow(c, opt, t, A)      one How to play layout ('a', 'b', 'c', 'd') over the softened cover, at its own time t (seconds since the cover began to soften)
   Home, the zoom and the hold are the zoom mock-up's own (zoom.mjs, unchanged). From GO the live pictures are the real app's (real-start.mjs). The cards, avatars, Cubo, the lettering and
   the palette are the app's own modules. */
import { drawInto, DISSOLVE_AT, DRIFT, HOLD, DISSOLVE } from './zoom.mjs';
import { color as pal, alpha as palAlpha } from '/src/games/assets/palette.js';
import { figure, cuboFigure } from '/src/toolbox/avatar-art.js';
import { drawCard } from '/src/games/figure.js';
import { lettering, standLandmarks, FONT, DESIGN_W as W, DESIGN_H as H } from '/src/games/results-stage.js';
import { armsBigger, START } from '/src/games/round-start.js';
export { W, H, DISSOLVE_AT };

export const HINT = 'Pop the balloons!', WORDS = 'Reach up high!';
export const KIDS = [
  { name: 'Maya', look: { colour: 'sky', face: { eyes: 'happy', mouth: 'smile' }, top: 'bow', outfit: 'plain', outfitColour: 'shade.card', extra: 'none' } },
  { name: 'Leo', look: { colour: 'green', face: { eyes: 'dot', mouth: 'grin' }, top: 'none', outfit: 'stripes', outfitColour: 'ui.gold', extra: 'none' } },
  { name: 'Ava', look: { colour: 'yellow', face: { eyes: 'wide', mouth: 'smile' }, top: 'none', outfit: 'plain', outfitColour: 'shade.card', extra: 'cheeks' } },
];
/* the timeline of the flow (seconds since the video began): the soften starts where the zoom mock's dissolve did */
export const SOFT_AT = DISSOLVE_AT, SOFT = 0.8;
export const GO_AT = SOFT_AT + 6.8, FLOW_END = GO_AT + 2.2;
export const LIVE_SKIP = 0.57;                 /* the live pictures are used from this long after GO (the real start's own fly-away is over by then) */

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeIn = (x) => Math.pow(clamp(x), 2.2);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x) => { x = clamp(x); const s = 1.70158; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* ---------- the softened cover: the one picture from tile to GO ---------- */
let lay = null;
/* k: 0 = the cover as it is held, 1 = softened (blur 11 px under the veil, the title gone). drift: the cover's slow zoom. */
export function softCover(c, A, k, drift){
  if (!lay) lay = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const l = lay.getContext('2d'); l.clearRect(0, 0, W, H);
  l.save(); l.translate(W / 2, H / 2); l.scale(1 + drift, 1 + drift); l.translate(-W / 2, -H / 2);
  l.drawImage(A.art, 0, 0, W, H); l.drawImage(A.shade, 0, 0, W, H);
  const ta = 1 - smooth(0, 0.55, k);                                    /* (the cover's own title fades out as it softens) */
  if (ta > 0){ l.globalAlpha = ta; l.drawImage(A.title, 0, 0, W, H); }
  l.restore();
  c.save();
  if (k > 0.001) c.filter = `blur(${(START.blurPx * k).toFixed(2)}px)`;
  c.drawImage(lay, 0, 0);
  c.restore();
  c.fillStyle = palAlpha('shade.paper', 0.16 * k); c.fillRect(0, 0, W, H);
  c.fillStyle = palAlpha('shade.ink', 0.34 * k); c.fillRect(0, 0, W, H);
}
const driftAt = (t) => DRIFT * (HOLD / (HOLD + DISSOLVE)) + 0.006 * Math.max(0, t - SOFT_AT);   /* (continues from the hold's drift, a little slower) */

/* ---------- small drawing helpers (the app's looks) ---------- */
/* a line of text in the name tags' style: white, ink edge (the same as round-start.js nameTag) */
export function line(c, text, x, y, size, maxW = 1500){
  c.save(); c.font = `800 ${size}px ${FONT}`;
  const w = c.measureText(text).width; if (w > maxW) size = Math.floor(size * maxW / w);
  c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.35); c.shadowBlur = size * 0.12; c.shadowOffsetY = size * 0.04;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, x, y);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, x, y);
  c.restore();
}
/* a child's body in the camera's picture, reaching: p 0 (arms down) .. 1 (arms up), as the tracker would see them. Landmarks in the 1920 x 1080 picture. */
export function reachLandmarks(p){
  const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 }));
  const put = (i, px, py) => { lm[i] = { x: px / W, y: py / H, v: 1 }; };
  const cx = 960, sy = 380, sx = 62, upper = 105, fore = 100, th = (8 + 90 * p) * Math.PI / 180;     /* (the child's own arm: 8 to 98 degrees from straight down) */
  put(0, cx, 230); put(23, cx - 30, 590); put(24, cx + 30, 590); put(25, cx - 32, 740); put(26, cx + 32, 740); put(27, cx - 34, 890); put(28, cx + 34, 890);
  for (const [sh, el, wr, d] of [[11, 13, 15, -1], [12, 14, 16, 1]]){
    const s = [cx + d * sx, sy], e = [s[0] + d * Math.sin(th) * upper, s[1] + Math.cos(th) * upper], w = [e[0] + d * Math.sin(th * 1.04) * fore, e[1] + Math.cos(th * 1.04) * fore];
    put(sh, ...s); put(el, ...e); put(wr, ...w);
  }
  return lm;
}
/* the reach, as the children copy it: the move's own four drawings (0, .5, 1, 1, five a second) smoothed, a moment behind Cubo */
const SEQ = [0, 0.5, 1, 1];
export function reachP(t){
  const u = ((t * 5) % 4 + 4) % 4, i = Math.floor(u), f = smooth(0, 1, u - i);
  return lerp(SEQ[i], SEQ[(i + 1) % 4], f);
}
/* one child drawn as the app draws a copying avatar (round-start.js avatar(): the landmarks moved onto a stand, the arms bigger) */
export function kid(c, k, x, base, S, t, lag = 0.1){
  const lm = standLandmarks(reachLandmarks(reachP(t - lag)), W, H, x, base, S);
  figure(c, armsBigger(lm), W, H, k.look, t, { lift: 0 });
}
function kids(c, xs, base, S, t, { rise = [1, 1, 1], away = 0 } = {}){
  KIDS.forEach((k, i) => {
    const r = rise[i] ?? 1;
    c.save(); c.globalAlpha *= Math.min(1, r * 2.5) * (1 - clamp((away - 0.35) / 0.65));
    kid(c, k, xs[i], base + (1 - easeOut(r)) * 260 + away * 420, S, t + i * 0.06, 0.1 + i * 0.03);
    c.restore();
  });
}
function floor(c, a){ const fy = 740, g = c.createLinearGradient(0, fy, 0, H); g.addColorStop(0, palAlpha('shade.ink', 0)); g.addColorStop(0.4, palAlpha('shade.ink', 0.22 * a)); g.addColorStop(1, palAlpha('shade.ink', 0.4 * a)); c.fillStyle = g; c.fillRect(0, fy, W, H - fy); }
const xsOf = (n, cx, sp) => Array.from({ length: n }, (_, i) => cx + (i - (n - 1) / 2) * sp);
const arrive = (t, at, len) => clamp((t - at) / len);

/* ---------- the four layouts ----------
   t: seconds since the cover began to soften (the first element arrives at 0.55, as in the app). o: { dock (0..1), away (0..1), goT } for A's flow */
export const LAYOUTS = {
  /* A. One card: the move card big in the middle, the hint as one plain line under it, small avatars along the bottom (no names) */
  a(c, t, o = {}){
    const dk = o.dock || 0, away = o.away || 0, ck = arrive(t, 0.55, 0.55), lk = arrive(t, 1.05, 0.35);
    const K = lerp(500, 210, dk), cy = lerp(405, 190, dk), ly = lerp(722, 368, dk), ls = lerp(60, 44, dk), al = 1 - clamp((away - 0.35) / 0.65), lal = 1 - clamp((t - (o.goT ?? 1e9)) / 0.12);
    c.save(); c.globalAlpha = Math.min(1, ck * 3) * al;
    const s = 0.55 + 0.45 * back(ck);
    c.translate(W / 2 - away * 340, cy + (1 - easeOut(ck)) * 70 - away * 640); c.rotate(-away * 0.5); c.scale(s, s);
    drawCard(c, 'reach', K, 0, 0, Math.max(0, t - 0.55));
    c.restore();
    c.save(); c.globalAlpha = lk * lal; c.translate(0, -away * 420); line(c, HINT, W / 2, ly, ls * (0.9 + 0.1 * back(lk))); c.restore();
    const rise = KIDS.map((_, i) => arrive(t, 0.7 + i * 0.12, 0.6));
    c.save(); floor(c, Math.min(...rise) * (1 - away)); c.restore();
    kids(c, xsOf(3, W / 2, 330), 1018, 215, t, { rise, away });
  },
  /* B. Do this / you: the card on the left half with "Do this" over it, the three avatars on the right half copying, close together; no bubble, no name */
  b(c, t){
    const ck = arrive(t, 0.55, 0.55), lk = arrive(t, 0.9, 0.35);
    c.save(); c.globalAlpha = lk; line(c, 'Do this', 480, 215, 76); c.restore();
    c.save(); c.globalAlpha = Math.min(1, ck * 3); const s = 0.55 + 0.45 * back(ck); c.translate(480, 540 + (1 - easeOut(ck)) * 70); c.scale(s, s); drawCard(c, 'reach', 470, 0, 0, Math.max(0, t - 0.55)); c.restore();
    const rise = KIDS.map((_, i) => arrive(t, 0.7 + i * 0.12, 0.6));
    kids(c, xsOf(3, 1400, 300), 780, 380, t, { rise });
  },
  /* C. Cubo shows you: no card; Cubo large in the middle doing the move, the hint as one line under him, the children small along the bottom copying */
  c(c, t){
    const ck = arrive(t, 0.4, 0.6), lk = arrive(t, 1.0, 0.35), s = 0.7 + 0.3 * back(ck);
    c.save(); c.globalAlpha = Math.min(1, ck * 3); c.translate(W / 2, 745); c.scale(s, s);
    cuboFigure(c, 0, 0, 560, 'reach', Math.max(0, t - 0.4), null, { arrows: true });
    c.restore();
    c.save(); c.globalAlpha = lk; line(c, HINT, W / 2, 822, 58); c.restore();
    const rise = KIDS.map((_, i) => arrive(t, 0.8 + i * 0.12, 0.6));
    c.save(); floor(c, Math.min(...rise)); c.restore();
    kids(c, xsOf(3, W / 2, 300), 1040, 150, t, { rise });
  },
  /* D. Words only: one big line in the round-start lettering style (smaller than Ready), the avatars along the bottom */
  d(c, t){
    c.save(); lettering(c, W, H, Math.max(0, t - 0.6), WORDS, 420, 0.5); c.restore();
    const rise = KIDS.map((_, i) => arrive(t, 0.8 + i * 0.12, 0.6));
    c.save(); floor(c, Math.min(...rise)); c.restore();
    kids(c, xsOf(3, W / 2, 440), 1024, 290, t, { rise });
  },
};
/* one layout over the softened cover at time t (seconds since it began to soften) */
export function drawHow(c, opt, t, A, o = {}){
  c.clearRect(0, 0, W, H);
  softCover(c, A, 1, driftAt(SOFT_AT + t));
  LAYOUTS[opt](c, t, o);
}

/* ---------- Ready... Set... GO! (the app's own lettering and stamps) ---------- */
let lcv = null;
function say(c, text, t0, t, sk, a, dy = 0){
  if (a <= 0) return;
  if (!lcv) lcv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const l = lcv.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.clearRect(0, 0, W, H);
  lettering(l, W, H, t - t0, text, 592, sk);
  c.save(); c.globalAlpha *= a; c.drawImage(lcv, 0, dy); c.restore();
}

/* ---------- the whole flow, option A ---------- */
export function drawFlow(c, t, A){
  if (t < SOFT_AT){ drawInto(c, t, A); return; }
  const tl = t - SOFT_AT, T = { ready: 5.4, set: 6.1, go: 6.8 };
  const k = easeInOut(tl / SOFT);                                    /* the cover softens */
  const u = tl - T.go;                                               /* seconds since GO */
  c.clearRect(0, 0, W, H);
  const veil = u < 0 ? k : k * (1 - easeOut(u / 0.4));              /* the blur clears over 0.4 s from GO */
  softCover(c, A, veil, driftAt(t));
  if (u > 0){                                                        /* the cover crosses to the live world */
    const i = Math.min(A.real.n - 1, A.real.goFrame + Math.round(LIVE_SKIP * 30) + Math.floor(u * 30));
    c.save(); c.globalAlpha = easeInOut(u / 0.5); c.drawImage(A.real.img(i), 0, 0, W, H); c.restore();
  }
  LAYOUTS.a(c, tl, { dock: easeInOut((tl - T.ready) / 0.5), away: u < 0 ? 0 : easeIn(u / 0.5), goT: T.go });
  if (tl >= T.ready && tl < T.set) say(c, 'Ready…', T.ready, tl, START.stamp.ready, clamp((T.set - tl) / 0.1));
  if (tl >= T.set && tl < T.go) say(c, 'Set…', T.set, tl, START.stamp.set, clamp((T.go - tl) / 0.1));
  if (tl >= T.go){ const lift = clamp((tl - T.go - START.goShown) / START.goLift); say(c, 'GO!', T.go, tl, START.stamp.go, 1 - easeOut(lift), -lift * 70); }
}

/* ---------- the contact sheet: the four How to play layouts, 2 x 2 ---------- */
export function drawSheet(c, A, t = 4.62){
  c.clearRect(0, 0, W, H); c.fillStyle = pal('shade.ink'); c.fillRect(0, 0, W, H);
  const names = { a: 'A  One card', b: 'B  Do this / you', c: 'C  Cubo shows you', d: 'D  Words only' };
  ['a', 'b', 'c', 'd'].forEach((o, i) => {
    const x = (i % 2) * (W / 2) + (i % 2 ? 3 : 0), y = Math.floor(i / 2) * (H / 2) + (i > 1 ? 3 : 0);
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, W / 2 - 3, H / 2 - 3); c.clip(); c.scale(0.5, 0.5);
    drawHow(c, o, t, A);
    c.restore();
    c.save(); c.translate(x, y); line(c, names[o], 160, 36, 30, 280); c.restore();
  });
}
