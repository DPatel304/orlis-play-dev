/* The Orlis signature (decisions 0089, 0094): two cubes hop in from far apart and land on the strike as the logo. Its picture at any moment, and its clock. */
import { lerp } from '../../math.js';
import { calmerMotion } from '../../toolbox/motion.js';
import { color } from '../../games/assets/palette.js';
import { h } from '../../toolbox/page.js';
import { StingClock } from '../../audio/launch-sting.js';

/* The scene (drawSignature drives it frame by frame): a glow, a ring, ten sparks, the Orlis logo whose two cubes (blue, violet) can hop in on their own, and a place for
   the picked game's name card. Colours: the logo's own classes (style.css tokens) and the palette by name for the sparks. */
const SPARKS = ['touch.skyBlue', 'touch.bubblegum', 'fav.purple', 'earth.snow', 'touch.tangerine', 'touch.skyBlue', 'earth.snow', 'touch.bubblegum', 'fav.purple', 'earth.snow'];
export function launchScene(){
  const el = h('div', 'lscene');
  const glow = h('div', 'lglow'), ring = h('div', 'lring'), logoWrap = h('div', 'llogo'), card = h('div', 'lcardwrap');
  const lg = h('span', 'lg',   /* (ink and the gradient, on the paper ground: owner, 2026-12-03) */
    '<svg class="lm" viewBox="0 0 100 100" aria-hidden="true"><g class="cb"><rect class="sq-b" x="4" y="40" width="56" height="56" rx="15"/></g>' +
    '<g class="cv"><g transform="rotate(10 66 34)"><rect class="sq-v" x="40" y="8" width="52" height="52" rx="14"/></g></g></svg><b>Orlis <i>Play</i></b>');
  logoWrap.appendChild(lg);
  el.append(glow, ring, logoWrap);
  const sparks = SPARKS.map((n) => { const d = h('div', 'lspark'); d.style.background = color(n); el.appendChild(d); return d; });
  el.appendChild(card);
  return { el, glow, ring, logoWrap, lg, cubeB: lg.querySelector('.cb'), cubeV: lg.querySelector('.cv'), word: lg.querySelector('b'), sparks, card };
}

/* the power-on signature's seconds: from its start to the landing, the cubes' three hops before it (holdAfter only counts frames for Signature.painted) */
export const TIMES = { lead: 1.9, hopFrom: -1.5, holdAfter: 1.2, leadReduced: 0.45 };

const ease = (x) => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const reducedMotion = () => calmerMotion();      /* (0095: the operating system's setting is not asked; Orlis's own "Calmer motion" is) */
const unit = (el) => { try { return parseFloat(getComputedStyle(el).getPropertyValue('--u')) || 10.8; } catch { return 10.8; } };

/* the cubes' three hops (two small, one big that lands on the strike): [start, end, from-fraction, to-fraction, height], seconds relative to the landing */
const HOPS = [[-1.5, -1.05, 1, 0.62, 48], [-1.05, -0.62, 0.62, 0.28, 42], [-0.62, 0, 0.28, 0, 70]];
const BLUE = [-260, 80, 32, 96, -25], VIOLET = [260, -40, 66, 34, 40];      /* where each cube starts (x, y offsets in the logo's own units), its centre, its starting tilt */

/* ---------- the picture, at T seconds after the landing (negative: before it) ---------- */
export function drawSignature(sc, T, reduced = false){
  if (!sc) return;
  const u = unit(sc.el);
  const { glow, ring, logoWrap, lg, cubeB, cubeV, word, sparks, card } = sc;
  if (!cubeB || !cubeV || !word) return;       /* (a page with no real markup: the tests' little DOM) */
  if (reduced){
    /* no hops, ring, sparks or breathing: the logo, in place, fades in; the card comes after */
    for (const g of [cubeB, cubeV]){ g.setAttribute('transform', ''); g.style.opacity = 1; }
    const k = ease((T + TIMES.leadReduced) / 0.4);
    logoWrap.style.opacity = k; word.style.opacity = 1; word.style.width = ''; word.style.clipPath = ''; lg.style.gap = '.28em';
    glow.style.opacity = 0.5 * k; glow.style.transform = 'scale(1)'; ring.style.opacity = 0; for (const d of sparks) d.style.opacity = 0;
    const ck = ease((T - 0.3) / 0.4); card.style.opacity = ck; card.style.transform = '';
    return;
  }
  /* the cubes: three hops from far apart to the logo; the big one lands on the strike */
  const place = (g, base, delay) => {
    let frac = 1, ht = 0, rot = base[4];
    for (const [a0, a1, f0, f1, H] of HOPS){
      const a = a0 + delay, b = a1 + delay;
      if (T >= a && T <= b){ const x = (T - a) / (b - a); frac = lerp(f0, f1, ease(x)); ht = Math.sin(Math.PI * x) * H; rot = lerp(base[4] * f0, base[4] * f1, ease(x)); break; }
      if (T > b){ frac = f1; rot = base[4] * f1; }
    }
    if (T > 0.01 + delay){ frac = 0; rot = 0; }
    const land = T >= -0.02 + delay ? Math.exp(-(T - delay) * 9) * Math.sin((T - delay) * 40) : 0;     /* the little wobble after landing */
    const dx = base[0] * frac, dy = base[1] * frac - ht;
    g.setAttribute('transform', `translate(${dx} ${dy}) rotate(${rot} ${base[2]} ${base[3]}) translate(${base[2]} ${base[3]}) scale(${1 + 0.1 * land} ${1 - 0.1 * land}) translate(${-base[2]} ${-base[3]})`);
    g.style.opacity = ease((T - HOPS[0][0] + 0.1) / 0.2);
  };
  place(cubeB, BLUE, 0);
  place(cubeV, VIOLET, 0.05);
  /* the glow and the ring on the strike; then the glow breathes */
  const burst = T >= 0 ? Math.exp(-T * 2.2) : 0, breathe = 0.5 + 0.5 * Math.sin((T - 0.4) / 3.4 * Math.PI * 2);
  glow.style.opacity = T < -0.62 ? 0 : (T < 0 ? ease((T + 0.62) / 0.62) * 0.35 : clamp(0.38 + 0.55 * burst + 0.12 * breathe * ease(T / 1.2)));
  glow.style.transform = `scale(${T < 0 ? 0.7 + 0.2 * ease((T + 0.62) / 0.62) : 0.9 + 0.35 * burst + 0.05 * breathe})`;
  const rk = clamp(T / 0.9);
  ring.style.opacity = T >= 0 ? (1 - rk) * 0.85 : 0; ring.style.transform = `scale(${0.5 + 3.4 * ease(rk)})`; ring.style.borderWidth = `${(1 - rk) * 0.9 * u + 1}px`;
  sparks.forEach((d, i) => {
    const a = (i / sparks.length) * Math.PI * 2 + 0.3, sk = clamp((T - 0.01) / 1.1);
    d.style.opacity = T >= 0 ? (1 - sk) : 0;
    const r = (7 + (i % 3) * 3) * u * ease(sk) * 1.8;
    d.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r - 2 * u * sk}px) rotate(${i * 40 + sk * 140}deg) scale(${1 - 0.5 * sk})`;
  });
  /* the wordmark pops in with the strike; the logo breathes gently after */
  const wk = ease(T / 0.5);
  if (word._w == null){ word.style.width = ''; word._w = word.offsetWidth || 0; }
  if (word._w) word.style.width = `${wk * word._w}px`;
  word.style.clipPath = `inset(-30% ${(1 - wk) * 100}% -30% -5%)`;
  lg.style.gap = `${0.28 * wk}em`;
  word.style.opacity = Math.min(1, wk * 1.6); word.style.transform = `scale(${0.94 + 0.06 * wk})`;
  const sw = Math.sin((T - 0.5) / 3.4 * Math.PI * 2), br = T > 0.5 ? 1 + 0.022 * sw : 1;
  logoWrap.style.transform = `scale(${br}) translateY(${-0.5 * u * (T > 0.5 ? sw : 0)}px)`;
  logoWrap.style.opacity = 1;
  /* the game's name card, a moment after the landing */
  const ck = ease((T - 0.6) / 0.5);
  card.style.opacity = ck; card.style.transform = `translateY(${(1 - ck) * 2.4 * u}px)`;
}

/* the signature playing: advance(dt) moves the clock and draws */
export class Signature extends StingClock {
  constructor(scene, { reduced = reducedMotion() } = {}){
    super(reduced ? TIMES.leadReduced : TIMES.lead); this.scene = scene; this.reduced = reduced;
    this.draw();
  }
  draw(){ drawSignature(this.scene, this.T, this.reduced); }
  /* (a skip: jump the clock; a sting not yet started is not started late) */
  jump(T){ if (!this.stung) this.muted = true; this.T = Math.max(this.T, T); this.step(); }
  step(){ super.step(); this.draw(); if (this.T >= TIMES.holdAfter) this.after++; }
}
