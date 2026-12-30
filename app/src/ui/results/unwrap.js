/* The unwrap (decisions 0106, 0107): after a round's results, a present that was popped in the round bursts open and the child's Cubo (whoever popped it; any child when it is unclear) comes up out
   of the box wearing the new item, then stands in the middle and poses in it. The look is the approved mock-up's g4 and g5 (docs/gifts-mock/): the dark Home look, rays, ribbons, confetti, the lid
   flung off, a glint on the item. NO WORDS at all (but for the cards below). Any key, OK or a tap after a moment skips to the end; the results' buttons come back when it is over (main.js holds them meanwhile).

     A new level of Create (0243) is the same present, with `cards` in place of the item: what is new to make games with, a picture and its word each (create/levels.js).

     showUnwrap({ item, cards, look, onDone, still })   look: the child's look as the crew draws them (crew.lookOf), with the new item among what they wear; still: the reduced-motion way (the end picture only)
       -> { layer, step(dt), draw(), skip(), close(), get t(), get done() }
   The frame is drawn from the time alone, so the same moment is the same picture (the stills in docs/gifts-built/ are made by stepping it). */
import { screen, h, orlisWord } from '../../toolbox/page.js';
import { sfx } from '../../audio/sound.js';
import { voice } from '../../audio/voice.js';
import { iconHTML } from '../../toolbox/icons.js';
import { PICTURES } from '../../create/pictures.js';
import { color } from '../../games/assets/palette.js';
import { body } from '../../toolbox/avatar-art.js';
import { wornOf } from '../../toolbox/accessories.js';
import { present, sparkle, streamer, rays, nightBackdrop, rnd, rr, INK, PAPERS } from '../../toolbox/gift-art.js';

const W = 1920, H = 1080;
export const UNWRAP = { burst: 1.0, settle: 1.9, hold: 5.6, cards: 7.5, fade: 0.45, skipAfter: 1.1 };
const ease = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const CONF = ['thing.cocoa', 'thing.orange', 'thing.teal', 'earth.snow', 'earth.peach', 'ui.gold'];

/* the confetti: fixed by a seed, so each piece's place is a function of the time */
function makeConfetti(n, seed){
  const r = rnd(seed), out = [];
  for (let i = 0; i < n; i++){
    const a = -Math.PI / 2 + (r() - 0.5) * 2.6, v = 500 + r() * 900;
    out.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, rot: r() * 6, vr: (r() - 0.5) * 10, s: 14 + r() * 22, kind: Math.floor(r() * 3), col: CONF[Math.floor(r() * CONF.length)], late: r() * 0.25 });
  }
  return out;
}
function drawConfetti(c, list, t, ox, oy){
  for (const p of list){
    const tt = t - p.late; if (tt <= 0) continue;
    const x = ox + p.vx * tt * Math.exp(-tt * 0.5), y = oy + p.vy * tt * Math.exp(-tt * 0.5) + 420 * tt * tt;
    if (y > H + 60) continue;
    c.save(); c.translate(x, y); c.rotate(p.rot + p.vr * tt); c.fillStyle = color(p.col); c.strokeStyle = INK(); c.lineWidth = 2.4; c.lineJoin = 'round';
    c.globalAlpha = Math.max(0, Math.min(1, 1.2 - tt * 0.18));
    if (p.kind === 0){ rr(c, -p.s * 0.5, -p.s * 0.22, p.s, p.s * 0.44, 2); c.fill(); c.stroke(); }
    else if (p.kind === 1){ c.beginPath(); c.arc(0, 0, p.s * 0.32, 0, 7); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(-p.s * 0.5, 0); c.quadraticCurveTo(-p.s * 0.25, -p.s * 0.5, 0, 0); c.quadraticCurveTo(p.s * 0.25, p.s * 0.5, p.s * 0.5, 0); c.lineWidth = 5; c.strokeStyle = color(p.col); c.stroke(); }
    c.restore();
  }
}
/* short burst strokes round a point */
function pops(c, cx, cy, r0, r1, n, k){
  c.save(); c.translate(cx, cy); c.lineCap = 'round'; c.globalAlpha = Math.max(0, 1 - k);
  for (let i = 0; i < n; i++){ const a = -Math.PI * 0.95 + i / (n - 1) * Math.PI * 0.9, l = (i % 2 ? r1 : r1 * 0.8) * (0.6 + 0.4 * k), a0 = r0 * (0.8 + 0.4 * k);
    c.beginPath(); c.moveTo(Math.cos(a) * a0, Math.sin(a) * a0); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.strokeStyle = INK(); c.lineWidth = 17; c.stroke(); c.strokeStyle = color('earth.snow'); c.lineWidth = 9; c.stroke(); }
  c.restore();
}

/* the whole frame at time t (seconds), on a 1920 x 1080 canvas */
export function drawUnwrap(c, t, { look, item, wrap = 0, bg = null, conf = null } = {}){
  const paper = PAPERS[wrap % PAPERS.length];
  if (bg) c.drawImage(bg, 0, 0, W, H); else nightBackdrop(c, W, H, { glow: { x: W / 2, y: H * 0.5, r: 900 } });
  rays(c, W / 2, H * 0.55, 1300, 16, 0.1 + t * 0.05, 0.13);
  const bx0 = W / 2, by0 = H * 0.9, S0 = 420;
  const A = Math.min(1, t / 0.55), B = smooth((t - UNWRAP.burst) / (UNWRAP.settle - UNWRAP.burst));      /* A: the box opens, B: Cubo steps out into the middle */
  const list = conf || makeConfetti(150, 11);
  const mouth = by0 - S0 * 0.7;
  /* the confetti, from the box's mouth */
  drawConfetti(c, list, Math.max(0, t - 0.1), bx0, mouth - 140);
  /* ribbons streaming out (they unroll, then hang) */
  const u = ease(A);
  if (u > 0.05 && B < 1){
    const f = (x, y) => [bx0 + (x - bx0) * u, mouth + (y - mouth) * u], k = 1 - B * 0.85;
    c.save(); c.globalAlpha = k;
    streamer(c, [[bx0 - 150, mouth + 10], [bx0 - 300, mouth - 190], [bx0 - 470, mouth - 210], [bx0 - 560, mouth - 360], [bx0 - 690, mouth - 420], [bx0 - 780, mouth - 330], [bx0 - 730, mouth - 250], [bx0 - 650, mouth - 290]].map(p => f(...p)), 40, { col: 'thing.orange' });
    streamer(c, [[bx0 + 150, mouth + 10], [bx0 + 310, mouth - 220], [bx0 + 480, mouth - 230], [bx0 + 600, mouth - 390], [bx0 + 730, mouth - 430], [bx0 + 800, mouth - 330], [bx0 + 740, mouth - 260]].map(p => f(...p)), 40, { col: 'thing.teal' });
    streamer(c, [[bx0 - 80, mouth - 10], [bx0 - 200, mouth - 330], [bx0 - 130, mouth - 520], [bx0 - 230, mouth - 640], [bx0 - 330, mouth - 600], [bx0 - 330, mouth - 520]].map(p => f(...p)), 34, { col: 'shade.card' });
    streamer(c, [[bx0 + 90, mouth - 10], [bx0 + 190, mouth - 340], [bx0 + 150, mouth - 540], [bx0 + 260, mouth - 650], [bx0 + 350, mouth - 600]].map(p => f(...p)), 34, { col: 'thing.orange' });
    c.restore();
  }
  /* the box: it slides to the right and shrinks as Cubo steps out; the lid is flung up and away, and comes down by the box */
  const bx = bx0 + 520 * B, by = by0 + 6 * B, S = S0 + (250 - S0) * B;
  const lidX = 280 + (bx0 - 560 - 280) * B, lidY = 350 + (by0 + 14 - 350) * B, lidA = -0.55 + 0.25 * B;
  c.save(); c.translate(lidX, lidY); c.rotate(lidA); present(c, 0, 0, 250 - 50 * B, { paper, tag: false, bow: true, shadow: false }); c.restore();
  present(c, bx, by, S, { paper, tag: false, open: true });
  /* Cubo, wearing the new item: up out of the box with the arms up, then in the middle, a wave and a wink */
  const rise = ease((t - 0.1) / 0.55), sizeQ = Math.round((540 + 100 * B) / 6) * 6;
  const cx = bx0 + (W / 2 - bx0) * B, base = (by0 - 105 + 260 * (1 - rise)) + (by0 - 20 - (by0 - 105)) * B;
  const face = B > 0.6 ? { eyes: 'wink', mouth: 'grin' } : { eyes: 'happy', mouth: 'grin' };
  try { body(c, cx, base, sizeQ, { ...look, face }, t, B > 0.6 ? 'wave' : 'cheer', { still: true }); } catch { /* (a drawing problem never stops the ending) */ }
  /* the front of the box over Cubo's feet while he is still in it */
  if (B < 1){ c.save(); c.beginPath(); c.rect(0, mouth - 6, W, 600); c.clip(); c.globalAlpha = 1 - B; present(c, bx, by, S, { paper, tag: false, open: true, shadow: false }); c.restore(); }
  pops(c, bx0, mouth - 60, 400, 500, 13, Math.min(1, t / 0.7));
  /* a glint on the item, and sparkles round the room, twinkling */
  const wear = wornOf(look), q = (t * 1.7) % 1;
  if (item && B > 0.4){ c.save(); c.globalAlpha = smooth((B - 0.4) / 0.6); sparkle(c, W / 2 - 84 + (/glasses/.test(item) ? 20 : 0), base - sizeQ * (wear && wear.hat ? 1.02 : 0.54), 54 + 10 * Math.sin(t * 5), 'earth.snow', 0.2); c.restore(); }
  [[-400, -620, 46, 0.2], [420, -700, 54, 0], [-620, -330, 36, 0.4], [650, -330, 40, 0.1], [250, -900, 34, 0.3], [-230, -940, 38, 0]].forEach(([dx, dy, r, a], i) => {
    const tw = 0.6 + 0.4 * Math.sin(t * 3 + i * 1.7); c.save(); c.globalAlpha = tw * Math.min(1, t / 0.6); sparkle(c, W / 2 + dx, H * 0.9 + dy * 0.8, r * tw, 'earth.snow', a + q); c.restore();
  });
}

/* what a new level opened: a headline and a row of cards over Cubo's head, popping in as he steps out of the box */
function levelCards(cards){
  const box = h('div', 'unwcards'), row = h('div', 'unwrow');
  for (const { label, piece, pic } of cards){
    const card = h('div', 'unwcard');
    card.innerHTML = piece ? iconHTML(piece, 160) : PICTURES[pic];
    card.appendChild(h('b', '', label)); row.appendChild(card);
  }
  box.append(orlisWord('New in Create!'), row);
  return box;
}

export function showUnwrap({ item, cards = null, look, onDone = () => {}, still = false, wrap = 0 } = {}){
  const layer = screen('dim unwrap'); layer.style.zIndex = 6;
  const cv = h('canvas', 'unwrapcv'); cv.width = W; cv.height = H; cv.setAttribute('aria-hidden', 'true');
  layer.appendChild(cv);
  if (cards){ layer.appendChild(levelCards(cards)); layer.classList.toggle('still', still); try { voice.say('Look! New things to make games with!', 'cubo'); } catch {} }
  const c = cv.getContext && cv.getContext('2d');
  let bg = null;
  try { if (typeof document !== 'undefined'){ const b = document.createElement('canvas'); b.width = W; b.height = H; const bc = b.getContext && b.getContext('2d'); if (bc){ nightBackdrop(bc, W, H, { glow: { x: W / 2, y: H * 0.5, r: 900 } }); bg = b; } } } catch { bg = null; }
  const conf = makeConfetti(150, 11);
  const total = cards ? UNWRAP.cards : still ? 2.6 : UNWRAP.hold;
  let t = still ? UNWRAP.settle + 0.6 : 0, closed = false, fading = 0, last = 0, raf = 0;
  const draw = () => { if (c) drawUnwrap(c, t, { look, item, wrap, bg, conf }); };
  const finish = () => { if (closed) return; closed = true; if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf); removeEventListener('keydown', key, true); layer.remove(); onDone(); };
  const skip = () => { if (closed || fading || t < UNWRAP.skipAfter) return false; t = Math.max(t, total); fading = 0.0001; return true; };
  const step = (dt) => {
    if (closed) return;
    t += dt;
    if (!fading && t >= total) fading = 0.0001;
    if (fading){ fading += dt; layer.style.opacity = String(Math.max(0, 1 - fading / UNWRAP.fade)); if (fading >= UNWRAP.fade) finish(); }
  };
  /* a key, OK or a tap skips; nothing goes through to the results under it */
  const key = (e) => { if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return; e.preventDefault && e.preventDefault(); e.stopPropagation && e.stopPropagation(); skip(); };
  addEventListener('keydown', key, true);
  layer.addEventListener('pointerdown', () => skip());
  const tick = (now) => { if (closed) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; step(dt); draw(); if (!closed) raf = requestAnimationFrame(tick); };
  draw();
  if (!still) sfx.giftPop && sfx.giftPop();
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick);
  return { layer, step, draw, skip, close: finish, get t(){ return t; }, get done(){ return closed; }, canvas: cv };
}
