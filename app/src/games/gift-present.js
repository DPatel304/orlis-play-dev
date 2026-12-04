/* The present in a round (decisions 0106, 0107): the shell, not the game, floats a wrapped present in over any game (a built-in one, a Store game, a sandboxed one: no game needs code for it),
   at a calm moment, near a child's hand. A reach pops it; if nobody reaches within a few seconds it drifts to a hand and pops anyway. Nothing can be failed.

     giftAllowed(state)        may it float in now? Never during How to play or Ready, Set, GO!, the pause card, a big moment, the last ten seconds, "Finished!" or the results; only once the round
                               is under way and a child is in view
     placeFor(hand)            where it floats for a hand: near it, clear of the HUD at the top and NEVER over the action's middle
     new GiftRun({ gift, onPop })   one present for one round (the shell makes at most one run a round, and ui/gift-rules.js presentFor picks which: a featured game's own present first, the
                               "any game" present only in a round of a game with none of its own); .step(dt, { allowed, hands, roundLeft, endless, paused }), .draw(c, W, H)
   It is drawn on the shell's own layer over the game (the same layer as the hand orbs' cursor on other pages), and pops on the hands the tracker gives (a hand is { x, y, seat }, shares of the
   picture), so it needs nothing from the game. The state is a plain object and every time is the shell's clock, so it is tested without a screen (test/gift-round.test.mjs). */
import { present, sparkle, confetti, PAPERS } from '../ui/gift-art.js';
import { color } from './assets/palette.js';

export const GIFT = {
  earliest: 20,        /* seconds into the round before it may come: the children are settled into the game */
  lastClear: 20,       /* not when fewer than this many seconds are left (the last ten are the clock's; it needs time to float, hang and drift) */
  lastTen: 10,         /* inside this a present still out is taken away (never in the last ten seconds; it comes in a later round) */
  calm: 1.6,           /* seconds with nothing big on screen before it floats in */
  floatIn: 1.3,        /* seconds it takes to float in */
  hang: 5,             /* seconds it hangs waiting for a reach, before it drifts to a hand */
  drift: 2.6,          /* the longest it drifts before it pops at the hand */
  size: 0.15,          /* the box's width, as a share of the screen's height */
  reach: 0.095,        /* how near a hand must come to pop it (screen heights) */
  burst: 0.75,         /* seconds of burst after it pops */
  hudTop: 0.25,        /* the corner pills and the clock are above this: it floats below them */
  middle: { x0: 0.3, x1: 0.7, y0: 0.3, y1: 0.74 }    /* the action's middle: the present is never here */
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* May a present float in now? `hands`: how many hands are in view; `moment`: a big moment (Freeze!, a gust) is showing; `over`: the game says the round is over. */
export function giftAllowed({ playing = false, paused = false, started = true, holding = false, over = false, roundLeft = Infinity, played = 0, endless = false, moment = false, hands = 0 } = {}){
  if (!playing || paused || !started || holding || over || moment) return false;
  if (hands < 1) return false;
  if (played < GIFT.earliest) return false;
  if (!endless && roundLeft < GIFT.lastClear) return false;
  return true;
}

/* Near a hand and out of the way: above it, below the HUD, and never in the middle (a hand in the middle gets the present beside it, at the nearer side). { x, y } shares of the picture. */
export function placeFor(hand){
  const m = GIFT.middle, half = GIFT.size / 2 * 0.6;
  let x = clamp(hand.x, 0.1, 0.9), y = clamp(hand.y - 0.2, GIFT.hudTop, 0.86);
  if (x > m.x0 - half && x < m.x1 + half && y > m.y0 - half && y < m.y1 + half) x = x < 0.5 ? m.x0 - half - 0.02 : m.x1 + half + 0.02;
  return { x, y };
}
export const inMiddle = (p) => p.x > GIFT.middle.x0 && p.x < GIFT.middle.x1 && p.y > GIFT.middle.y0 && p.y < GIFT.middle.y1;

export class GiftRun {
  constructor({ gift, onPop = () => {}, onShow = () => {} } = {}){
    this.gift = gift; this.onPop = onPop; this.onShow = onShow;
    this.state = 'wait';          /* wait -> in (floating in, then hanging) -> drift -> burst -> done */
    this.calmT = 0; this.age = 0; this.driftT = 0; this.burstT = 0; this.t = 0;
    this.x = 0.5; this.y = 0; this.who = -1; this.popped = false; this.parts = [];
  }
  get active(){ return this.state === 'in' || this.state === 'drift' || this.state === 'burst'; }
  get done(){ return this.state === 'done'; }
  /* taken away without popping (Finished!, the last ten seconds, the round ended): the present is still unopened and may come in a later round */
  cancel(){ if (this.state !== 'burst' && this.state !== 'done'){ this.state = 'done'; this.cancelled = true; } }
  /* the hand nearest to a point (shares of the picture), and how far (screen heights) */
  _near(hands, W, H){
    let best = null, bd = Infinity;
    for (const h of hands){ const d = Math.hypot((h.x - this.x) * W, (h.y - this.y) * H) / H; if (d < bd){ bd = d; best = h; } }
    return best ? { hand: best, d: bd } : null;
  }
  _pop(hand){
    if (this.popped) return;
    this.popped = true; this.state = 'burst'; this.burstT = 0;
    this.who = hand && hand.seat != null ? hand.seat : -1;
    if (hand){ this.x = this.x * 0.5 + hand.x * 0.5; this.y = this.y * 0.5 + hand.y * 0.5; }
    try { this.onPop({ seat: this.who, x: this.x, y: this.y, item: this.gift && this.gift.item, n: this.gift && this.gift.n }); } catch { /* (a failing sound never stops the round) */ }
  }
  step(dt, { allowed = false, hands = [], roundLeft = Infinity, endless = false, paused = false, W = 1920, H = 1080 } = {}){
    if (paused || this.state === 'done') return;
    this.t += dt;
    if (this.state === 'wait'){
      if (!allowed){ this.calmT = 0; return; }
      this.calmT += dt;
      if (this.calmT < GIFT.calm || !hands.length) return;
      const from = hands.slice().sort((a, b) => a.seat - b.seat)[0], spot = placeFor(from);
      this.x = spot.x; this.y = spot.y - 0.22; this.tx = spot.x; this.ty = spot.y; this.age = 0; this.state = 'in';
      try { this.onShow({ item: this.gift && this.gift.item }); } catch { /* (a failing sound never stops the round) */ }
      return;
    }
    if (this.state === 'burst'){
      this.burstT += dt;
      if (this.burstT >= GIFT.burst) this.state = 'done';
      return;
    }
    /* floating in, hanging, or drifting to a hand */
    const near = hands.length ? this._near(hands, W, H) : null;
    if (!endless && roundLeft <= GIFT.lastTen){ this.cancel(); return; }
    if (this.state === 'in'){
      /* nobody in view: it waits where it is (the clock for its hang does not run) */
      if (near) this.age += dt;
      const kin = clamp(this.age / GIFT.floatIn, 0, 1), k = 1 - Math.pow(1 - kin, 3);
      /* it keeps near a hand: slowly, so a reach can be aimed */
      if (near){ const spot = placeFor(near.hand); this.tx = spot.x; this.ty = spot.y; }
      this.x += (this.tx - this.x) * Math.min(1, dt * 1.6);
      const want = this.ty - (1 - k) * 0.22;
      this.y += (want - this.y) * Math.min(1, dt * 6);
      if (near && near.d <= GIFT.reach && kin >= 0.5){ this._pop(near.hand); return; }
      if (near && this.age >= GIFT.floatIn + GIFT.hang){ this.state = 'drift'; this.driftT = 0; }
      return;
    }
    if (this.state === 'drift'){
      this.driftT += dt;
      if (!near) return;
      /* faster the longer it drifts */
      const v = 0.22 + 0.35 * this.driftT;                /* (screen heights a second) */
      const dx = (near.hand.x - this.x) * W, dy = (near.hand.y - this.y) * H, len = Math.hypot(dx, dy) || 1e-6, step = Math.min(len, v * H * dt);
      this.x += dx / len * step / W; this.y += dy / len * step / H;
      const d2 = this._near(hands, W, H);
      if (d2 && (d2.d <= GIFT.reach * 0.6 || this.driftT >= GIFT.drift)) this._pop(d2.hand);
    }
  }

  /* the present, over the game (the shell's own layer) */
  draw(c, W, H){
    if (!this.active) return;
    const s = GIFT.size * H, wob = Math.sin(this.t * 2.4) * 0.006 * H, cx = this.x * W, cy = this.y * H + wob;
    c.save();
    if (this.state === 'burst'){
      const k = clamp(this.burstT / GIFT.burst, 0, 1);
      /* a ring of sparkles flying out, a little confetti, the box gone */
      for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2 + 0.3, r = s * (0.3 + 1.4 * Math.sqrt(k)); c.globalAlpha = 1 - k; sparkle(c, cx + Math.cos(a) * r, cy + Math.sin(a) * r, s * (0.16 - 0.08 * k), 'earth.snow', a); }
      c.globalAlpha = (1 - k) * 0.9;
      confetti(c, 22, { x: cx - s, y: cy - s, w: s * 2, h: s * 2 }, 5, { fromX: cx, fromY: cy, spread: 1 + 2 * k, scale: 0.6 });
      c.restore(); return;
    }
    /* a soft glow behind, the present (tilting a little), and a few sparkles that turn */
    const fade = this.state === 'in' ? clamp(this.age / (GIFT.floatIn * 0.6), 0, 1) : 1;
    c.globalAlpha = fade;
    const g = c.createRadialGradient(cx, cy, s * 0.1, cx, cy, s * 1.3); g.addColorStop(0, color('earth.snow') + '8c'); g.addColorStop(1, color('earth.snow') + '00');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, s * 1.3, 0, Math.PI * 2); c.fill();
    const k = this.gift ? ((this.gift.n || 1) - 1) % PAPERS.length : 0;
    present(c, cx, cy + s * 0.62, s, { paper: PAPERS[k], item: this.gift && this.gift.item, tilt: Math.sin(this.t * 1.7) * 0.08, shadow: false });
    for (let i = 0; i < 3; i++){ const a = this.t * 1.1 + i * 2.1; sparkle(c, cx + Math.cos(a) * s * 0.95, cy + Math.sin(a * 0.8) * s * 0.6, s * 0.1, 'earth.snow', a); }
    c.restore();
  }
}
