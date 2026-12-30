/* The shared round START, as a MOCK (nothing here is in the app): "How to play" over the blurred world, then Ready... Set... GO!, then the real game.
   The mirror of the new ending (docs/round-end/mock/ending.mjs, whose lettering, veil and blur this reuses). Everything is a pure function of the time `t`
   (seconds since the video began), so any frame can be drawn on its own: drawStart(c, variant, t, { real }).
   It draws with the app's own pieces: Pop Party's Scene (the sky, clouds, hills and grass), the move card (drawCard from games/figure.js, the 'reach' move),
   the avatar art (body), the hint bubble (sayBubble from games/hud.js), the palette by name (color), the app's font, and "Finished!"'s lettering style.
   The seconds after GO are pictures of the REAL Pop Party (real-run.mjs), with no card and no hint words over them. */
import { color as pal, alpha as palAlpha } from '/src/games/assets/palette.js';
import { body, blinkAt } from '/src/toolbox/avatar-art.js';
import { drawCard } from '/src/games/figure.js';
import { sayBubble, hud } from '/src/games/hud.js';
import { Scene } from '/src/games/pop-party-scene.js';
import { lettering, W, H, FONT, SCENES } from '../../round-end/mock/ending.mjs';
export { W, H };

/* ---------- the timelines (seconds since the video began) ---------- */
const GAP = 0.7;                       /* Ready... and Set... each hold this long; GO! is on its own timing below */
export const VARIANTS = {
  /* from the blurred world fading in (out of the launch cover's dark), through How to play, the three words, and 2.8 s after GO */
  first: { how: true, fadeIn: 0.55, ready: 5.4, tail: 2.8, tries: [1.9, 2.7, 3.8] },
  /* "Play again": no How to play; the world blurs straight in, then the three words */
  again: { how: false, fadeIn: 0.35, ready: 0.35, tail: 2.8 }
};
for (const v of Object.values(VARIANTS)){ v.set = v.ready + GAP; v.go = v.set + GAP; v.end = v.go + v.tail; }
export const GO_SHOWN = 0.85;          /* GO! stays this long, then lifts away */
export const CLEAR = 0.4;              /* the blur clears this fast on GO */
export const AWAY = 0.5;               /* the card, name, line and avatars fly away this fast */
export const DOCK = 0.5;               /* how long the card, name and line take to move up and shrink when Ready... begins */
export const BLUR = 11;                /* the same blur as the ending's */
const SCENE_AT_GO = 6.8;               /* the world's own clock at GO is the same in both variants (and in the real frames), so the clouds carry on without a jump */
export const SCENE_OFFSET_GO = SCENE_AT_GO;

/* ---------- helpers ---------- */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeIn = (x) => Math.pow(clamp(x), 2.2);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const back = (x) => { x = clamp(x); const s = 1.70158; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };   /* ease-out with a small overshoot */
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------- the world: Pop Party's own Scene, stepped forward in 1/30 s (sky p = 0, morning; a light breeze of its own) ---------- */
let scene = null, sceneT = 0;
const worldCanvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
const letterCanvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
const blurCanvas =typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: W, height: H }) : null;
function drawWorld(t){
  if (!scene || t < sceneT - 1e-6){ scene = new Scene(); sceneT = 0; scene.step(1 / 60, { t: 0, p: 0, storm: false, wind: 0, joy: 0, look: 0.5, rainbow: false }); }
  while (sceneT < t - 1e-6){ sceneT = Math.min(t, sceneT + 1 / 30); scene.step(1 / 30, { t: sceneT, p: 0, storm: false, wind: 0, joy: 0, look: 0.5, rainbow: false }); }
  const w = worldCanvas.getContext('2d'); w.clearRect(0, 0, W, H);
  scene.drawBack(w, W, H); scene.drawFront(w, W, H);
  return worldCanvas;
}

/* ---------- small pieces ---------- */
function nameTag(c, text, x, y, size = 58){
  c.save(); c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, x, y);
  c.fillStyle = pal('earth.snow'); c.fillText(text, x, y);
  c.restore();
}
/* the game's name in the title style (the home hero's: bold, white; here with the ink edge the name tags have, so it reads over any world) */
function gameName(c, text, x, y, size){
  c.save(); c.translate(x, y); c.font = `900 ${Math.round(size)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.shadowColor = palAlpha('shade.ink', 0.4); c.shadowBlur = size * 0.14; c.shadowOffsetY = size * 0.06;
  c.lineWidth = size * 0.2; c.strokeStyle = pal('shade.ink'); c.strokeText(text, 0, 0);
  c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = pal('earth.snow'); c.fillText(text, 0, 0);
  c.restore();
}
/* the app's own hint bubble (hud.js sayBubble), drawn at a size and place of our choosing */
function hint(c, text, x, y, scale, alpha){
  if (alpha <= 0) return;
  hud.introText = text; hud.introDone = true; hud.spoken = true;       /* (it is not the round's first words arriving: no arrival move, no speech) */
  c.save(); c.globalAlpha *= alpha; c.translate(x, y); c.scale(scale, scale); c.translate(-x, -y);
  sayBubble(c, W, H, { icon: 'balloon', text, t: 5, x: x / W, y: y / H, until: Infinity, row: 1 });
  c.restore();
}

/* the players (the end mock's three: Maya blue, Leo green, Ava pink) */
const PLAYERS = SCENES.players.players;
const AV = { s: 220, base: 950, tagY: 1018, xs: [480, 960, 1440] };

/* a player trying the move: stands and watches the card (alive: breathing, blinking), then copies it, arms up, in beats a little different for each,
   with a small hop as the arms go up. i: 0..2; t: the video's time; start: when this one begins (Ava is late). */
function attempt(i, t, start){
  const u = t - start;
  if (u < 0) return { pose: 'stand', bob: 0, local: t };
  const period = 0.9 + 0.06 * i, ph = (u % period) / period, up = ph < 0.7;
  const hop = up ? Math.sin(Math.PI * Math.min(1, ph / 0.2)) * 0.055 : 0;
  return { pose: up ? 'reach' : 'stand', bob: hop, local: t };
}

/* ---------- one frame ---------- */
/* v: a VARIANTS entry. real: { img, n } the pictures of the real play (img(i) gives the i-th, n of them) or null */
export function drawStart(c, v, t, { real = null } = {}){
  const { how, ready, set, go } = v;
  const sinceGo = t - go;
  c.clearRect(0, 0, W, H);

  /* the world: blurred and veiled (the ending's blur and veil), the blur easing in at the start and clearing fast on GO */
  const into = easeOut(t / v.fadeIn), clear = sinceGo < 0 ? 0 : easeOut(sinceGo / CLEAR), ve = into * (1 - clear);
  const w = drawWorld(SCENE_AT_GO - go + t + (how ? 0 : 0));
  const bl = BLUR * ve;
  const b = blurCanvas.getContext('2d'); b.clearRect(0, 0, W, H);
  b.save(); b.filter = `blur(${bl.toFixed(2)}px)`; b.translate(W / 2, H / 2); b.scale(1 + 0.06 * ve, 1 + 0.06 * ve); b.drawImage(w, -W / 2, -H / 2, W, H); b.restore();
  c.drawImage(blurCanvas, 0, 0);
  c.fillStyle = palAlpha('shade.paper', 0.16 * ve); c.fillRect(0, 0, W, H);
  c.fillStyle = palAlpha('shade.ink', 0.34 * ve); c.fillRect(0, 0, W, H);

  /* the real game comes in under everything that is flying away, over the clearing blur */
  if (real && sinceGo >= 0){
    const i = Math.min(real.n - 1, Math.floor(sinceGo * 30 + 1e-6));
    c.save(); c.globalAlpha = easeOut(sinceGo / CLEAR); c.drawImage(real.img(i), 0, 0, W, H); c.restore();
  }

  /* the floor shade under the players (the ending's), only while they are there */
  const away = easeIn(sinceGo / AWAY);                     /* 0 before GO, 1 when everything has gone */
  if (how && away < 1){
    const rise = easeInOut((t - 0.6) / 0.6), fy = 760, a = rise * (1 - away);
    const g = c.createLinearGradient(0, fy, 0, H); g.addColorStop(0, palAlpha('shade.ink', 0)); g.addColorStop(0.3, palAlpha('shade.ink', 0.4 * a)); g.addColorStop(1, palAlpha('shade.ink', 0.62 * a));
    c.fillStyle = g; c.fillRect(0, fy, W, H - fy);
  }

  if (how && away < 1){
    /* where the name, the card and the line are: big in the middle for How to play, smaller and higher once Ready... begins (the words need the middle) */
    const dk = easeInOut((t - ready) / DOCK);
    const nameY = lerp(100, 70, dk), nameS = lerp(104, 76, dk);
    const K = lerp(360, 200, dk), cardY = lerp(365, 205, dk);
    const lineY = lerp(630, 375, dk), lineS = lerp(2.2, 1.4, dk);
    /* they fly off on GO: up and out, speeding up, a little turn on the card */
    const fly = away;
    const al = 1 - clamp((away - 0.35) / 0.65);

    /* the name drops in first, then the card pops up with a bounce, then the words */
    const nk = clamp((t - 0.25) / 0.5), ck = clamp((t - 0.55) / 0.55), lk = clamp((t - 1.05) / 0.35);
    c.save(); c.globalAlpha = Math.min(1, nk * 3) * al;
    c.translate(0, -fly * 520 + (1 - back(nk)) * -90);
    gameName(c, 'Pop Party', W / 2, nameY, nameS * (0.8 + 0.2 * back(nk)));
    c.restore();

    c.save(); c.globalAlpha = Math.min(1, ck * 3) * al;
    const cs = (0.55 + 0.45 * back(ck)), cdy = (1 - easeOut(ck)) * 70;
    c.translate(W / 2 - fly * 340, cardY + cdy - fly * 640); c.rotate(-fly * 0.5); c.scale(cs, cs);
    drawCard(c, 'reach', K, 0, 0, Math.max(0, t - 0.55));
    c.restore();

    c.save(); c.translate(0, -fly * 420);
    hint(c, 'Pop the balloons!', W / 2, lineY, lineS * (0.88 + 0.12 * back(lk)), lk * al);
    c.restore();

    /* the three players along the bottom, copying the children live */
    PLAYERS.forEach((p, i) => {
      const rk = clamp((t - 0.7 - i * 0.12) / 0.6), rise = (1 - easeOut(rk)) * 260 + fly * 420;
      const tt = t + i * 0.37, at = attempt(i, t, v.tries[i]);
      const bob = Math.abs(Math.sin(tt * Math.PI * 1.5)) * AV.s * 0.012 + at.bob * AV.s;
      c.save(); c.globalAlpha = Math.min(1, rk * 2.5) * al;
      body(c, AV.xs[i], AV.base + rise - bob, AV.s, p.look, tt, at.pose, { face: { blink: blinkAt(tt), look: null, talk: null }, still: false });
      nameTag(c, p.name, AV.xs[i], AV.tagY + rise);
      c.restore();
    });
  }

  /* Ready... Set... GO!, each stamping in over the one before, in the lettering of "Finished!" (GO! the biggest) */
  /* (lettering() sets its own opacity for the stamp, so it is drawn on a layer of its own and that layer is faded and moved) */
  const LY = how ? 592 : H * 0.5;
  const say = (text, t0, k, alpha, dy = 0) => {
    if (alpha <= 0) return;
    const l = letterCanvas.getContext('2d'); l.clearRect(0, 0, W, H);
    lettering(l, t - t0, text, LY, k);
    c.save(); c.globalAlpha = alpha; c.drawImage(letterCanvas, 0, dy); c.restore();
  };
  /* (each word is gone, in its last tenth of a second, before the next stamps in: they never overlap) */
  if (t >= ready && t < set) say('Ready…', ready, 0.92, clamp((set - t) / 0.1));
  if (t >= set && t < go) say('Set…', set, 1.0, clamp((go - t) / 0.1));
  if (t >= go){
    const k = clamp((t - go - GO_SHOWN) / 0.35);
    say('GO!', go, 1.32, 1 - easeOut(k), -k * 70);
  }
}
