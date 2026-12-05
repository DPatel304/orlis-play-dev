/* Pop Party balloon look lab (step 1 of the rebuild: options for the owner to choose from; capture only, changes no game code).
   Loaded in the page by tools/pop-party-balloons-shots.mjs. It swaps ONE method (`_balloon`) on the running round, on that instance only, so the real scene,
   hand orbs, grass and light are the game's own and only the balloon drawing differs. Nothing here is imported by the app.
   Colours: object colours and snow by palette name (thing.*, earth.snow); the few candidate colours the palette does not have yet (cream, copper, scarlet,
   lime) are plain codes below, each tested for delta E in tools/pop-party-balloons-de.mjs and reported in docs/pop-party-balloons/README.md. */
import { balloonPath, drawBalloon } from '../src/games/pop-party-scene.js';
import { color, alpha } from '../src/games/assets/palette.js';
import { setPlayerColours } from '../src/tracking/player-colours.js';

export const CAND = { cream: '#fff3df', creamShade: '#ead9bd', copper: '#b87333', copperLight: '#f0b68a', copperDark: '#7a4520', scarlet: '#ff1a1a', scarletDark: '#b80000', lime: '#bfff00', limeDark: '#6f9a00' };
const OBJ = ['thing.orange', 'thing.teal', 'thing.cocoa'];
const TAU = 6.2832;

/* a balloon's own number from what the round already gave it (its phase), so a given balloon is the same in every option and the sky has variety */
const idOf = (b) => Math.floor(((b.ph * 7919) % 1 + 1) % 1 * 60);

function star(c, x, y, r, n = 5, inner = 0.45){
  c.beginPath();
  for (let i = 0; i < n * 2; i++){ const a = -1.5708 + i * Math.PI / n, d = i % 2 ? r * inner : r; i ? c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : c.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  c.closePath(); c.fill();
}
function sparkle(c, x, y, r){ star(c, x, y, r, 4, 0.28); }

/* the common skeleton: knot, body, pattern, shade, rim, shine. spec: { base, grad?, pattern?, shine?: 'cel'|'gloss', edge?, ribbon? } */
function paint(c, r, spec){
  const base = spec.base;
  c.fillStyle = spec.knot || base;
  c.beginPath(); c.moveTo(r * 0.12, r * 1.18); c.lineTo(-r * 0.12, r * 1.18); c.lineTo(0, r * 0.96); c.closePath(); c.fill();
  if (spec.ribbon) ribbon(c, r, spec.ribbon);
  balloonPath(c, r);
  if (spec.grad){
    const g = c.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.1, -r * 0.1, -r * 0.1, r * 1.35);
    spec.grad.forEach(([o, col]) => g.addColorStop(o, col));
    c.fillStyle = g;
  } else c.fillStyle = base;
  c.fill();
  c.save(); balloonPath(c, r); c.clip();
  if (spec.pattern) spec.pattern(c, r);
  c.fillStyle = alpha('shade.shadow', spec.shadeA ?? 0.2);
  c.beginPath(); c.ellipse(r * 0.62, r * 0.35, r * 0.85, r * 1.25, 0, 0, TAU); c.fill();
  const rim = c.createLinearGradient(-r, 0, -r * 0.72, 0); rim.addColorStop(0, alpha('sky.sun', 0.6)); rim.addColorStop(1, alpha('sky.sun', 0));
  c.fillStyle = rim; c.fillRect(-r * 1.1, -r * 1.3, r * 0.5, r * 2.6);
  if (spec.shine === 'gloss'){
    /* a bounce of sky light low on the shaded side, so the dark side is not dead */
    const bl = c.createRadialGradient(r * 0.45, r * 0.72, 0, r * 0.45, r * 0.72, r * 0.7);
    bl.addColorStop(0, alpha('sky.sunGlow', 0.4)); bl.addColorStop(1, alpha('sky.sunGlow', 0));
    c.fillStyle = bl; c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.5);
  }
  c.restore();
  c.fillStyle = alpha('earth.snow', 0.85);
  c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.13, r * 0.26, 0.5, 0, TAU); c.fill();
  c.beginPath(); c.arc(-r * 0.2, -r * 0.7, r * 0.05, 0, TAU); c.fill();
  if (spec.shine === 'gloss'){
    c.fillStyle = alpha('earth.snow', 0.5);
    c.beginPath(); c.ellipse(-r * 0.5, -r * 0.18, r * 0.05, r * 0.11, 0.5, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(r * 0.5, -r * 0.5, r * 0.04, r * 0.07, -0.5, 0, TAU); c.fill();
  }
  if (spec.edge){ balloonPath(c, r); c.strokeStyle = spec.edge; c.lineWidth = Math.max(1.5, r * 0.04); c.stroke(); }
}

/* a pair of curled ribbon tails at the knot */
function ribbon(c, r, col){
  c.save(); c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(2, r * 0.07);
  for (const d of [-1, 1]){
    c.beginPath(); c.moveTo(0, r * 1.14);
    c.bezierCurveTo(d * r * 0.3, r * 1.3, -d * r * 0.1, r * 1.45, d * r * 0.28, r * 1.58);
    c.bezierCurveTo(d * r * 0.4, r * 1.64, d * r * 0.5, r * 1.58, d * r * 0.42, r * 1.5);
    c.stroke();
  }
  c.restore();
}

/* ---- patterns, drawn clipped to the body, in the second colour ---- */
const stripes = (col, n = 3) => (c, r) => {
  c.fillStyle = col;
  for (let k = 0; k < n; k++){
    const a = r * (0.18 + k * 0.5 / n * 1.0) , b2 = a + r * 0.5 / n * 0.8;
    for (const d of [-1, 1]){
      c.beginPath(); c.ellipse(0, 0, d > 0 ? b2 : a, r * 1.1, 0, -1.5708, 1.5708, d < 0);
      c.ellipse(0, 0, d > 0 ? a : b2, r * 1.1, 0, 1.5708, -1.5708, d > 0);
      c.fill();
    }
  }
};
const meridians = (col, n = 3) => (c, r) => {
  /* bands of one colour sweeping from the knot to the top, like a beach ball: alternating wedges */
  c.fillStyle = col;
  for (let k = 0; k < n; k++){
    const x0 = -r * 1.1 + (k * 2 + 0.5) * r * 2.2 / (n * 2 - 0 + 1) * 1.0;
    c.beginPath(); c.moveTo(x0, -r * 1.1); c.quadraticCurveTo(x0 + r * 0.25, 0, x0 * 0.55, r * 1.05);
    c.lineTo(x0 * 0.55 + r * 0.34, r * 1.05); c.quadraticCurveTo(x0 + r * 0.25 + r * 0.34, 0, x0 + r * 0.34, -r * 1.1); c.closePath(); c.fill();
  }
};
const dots = (col) => (c, r) => {
  c.fillStyle = col;
  const lats = [-0.62, -0.2, 0.22, 0.62], lons = [-1.05, -0.35, 0.35, 1.05];
  lats.forEach((la, i) => lons.forEach((lo, j) => {
    const lon = lo + (i % 2 ? 0.35 : 0), x = Math.sin(lon) * Math.cos(la) * r * 0.96, y = Math.sin(la) * r * 0.98, sx = Math.max(0.35, Math.cos(lon));
    c.beginPath(); c.ellipse(x, y, r * 0.115 * sx, r * 0.115, 0, 0, TAU); c.fill();
  }));
};
const stars = (col) => (c, r) => {
  c.fillStyle = col;
  [[-0.5, -0.25, 0.2], [0.1, 0.05, 0.24], [-0.1, -0.62, 0.14], [0.42, -0.4, 0.15], [-0.45, 0.4, 0.15], [0.35, 0.5, 0.13]].forEach(([x, y, s]) => star(c, x * r, y * r, s * r));
};
const twoTone = (col) => (c, r) => {
  c.fillStyle = col; c.beginPath(); c.moveTo(-r * 1.2, -r * 1.2); c.lineTo(r * 1.2, -r * 1.2); c.lineTo(r * 1.2, -r * 0.05);
  c.bezierCurveTo(r * 0.6, r * 0.25, -r * 0.6, -r * 0.35, -r * 1.2, -r * 0.05); c.closePath(); c.fill();
};
const band = (col) => (c, r) => {
  c.fillStyle = col; c.beginPath(); c.moveTo(-r * 1.2, r * 0.12); c.bezierCurveTo(-r * 0.4, r * 0.34, r * 0.4, -r * 0.06, r * 1.2, r * 0.16);
  c.lineTo(r * 1.2, r * 0.42); c.bezierCurveTo(r * 0.4, r * 0.2, -r * 0.4, r * 0.6, -r * 1.2, r * 0.38); c.closePath(); c.fill();
};
const hearts = (col) => (c, r) => {
  c.fillStyle = col;
  for (const [x, y, s] of [[-0.35, -0.1, 0.2], [0.3, 0.2, 0.17], [0.0, -0.55, 0.13]]){
    c.save(); c.translate(x * r, y * r); c.scale(s * r / 10, s * r / 10); c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-10, -3, -4, -10, 0, -4); c.bezierCurveTo(4, -10, 10, -3, 0, 4); c.fill(); c.restore();
  }
};

const glossGrad = (name) => [[0, color(name, 'light')], [0.45, color(name)], [1, color(name, 'shade')]];

/* ---- the options: each is { name, spec(b) -> spec for a normal balloon, rainbow(b, t) -> spec, giant(b) } ---- */
export const OPTIONS = {
  A: {
    title: 'A. Three rich colours',
    note: 'orange, teal, cocoa only; glossy: lit from the top left, a bounce of sky light low on the shaded side',
    spec(b){ const n = OBJ[idOf(b) % 3]; return { base: color(n), grad: glossGrad(n), shine: 'gloss' }; },
    rainbow(b, t){
      /* the three object colours sweep round, with a bright sparkle edge */
      const cols = OBJ.map(n => color(n)); const k = (t * 0.9) % 3;
      return { base: cols[0], grad: [[0, color(OBJ[Math.floor(k) % 3], 'light')], [0.5, cols[Math.floor(k) % 3]], [1, color(OBJ[(Math.floor(k) + 1) % 3], 'shade')]], shine: 'gloss', pattern: sweep(t, cols) };
    },
    giant(){ return { base: color('thing.orange'), grad: glossGrad('thing.orange'), shine: 'gloss' }; }
  },
  B: {
    title: 'B. Object colours with patterns',
    note: 'orange, teal, cocoa; variety from white stripes, dots, stars, two-tone, bands and hearts',
    spec(b){
      const i = idOf(b), n = OBJ[i % 3], k = Math.floor(i / 3) % 6, w = color('earth.snow'), other = color(OBJ[(i + 1) % 3]);
      const pattern = [stripes(w, 3), dots(w), stars(w), twoTone(other), band(w), hearts(w)][k];
      return { base: color(n), grad: glossGrad(n), pattern, shine: 'gloss' };
    },
    rainbow(b, t){ const cols = OBJ.map(n => color(n)); return { base: cols[0], grad: [[0, color('thing.orange', 'light')], [1, color('thing.orange', 'shade')]], pattern: sweep(t, cols, true), shine: 'gloss' }; },
    giant(){ return { base: color('thing.teal'), grad: glossGrad('thing.teal'), pattern: stripes(color('earth.snow'), 4), shine: 'gloss' }; }
  },
  C: {
    title: 'C. Party: cream and foil',
    note: 'cream balloons with object-colour dots, stripes and ribbons, and copper foil; a thin ink edge keeps the cream off the sky',
    spec(b){
      const i = idOf(b), n = OBJ[i % 3], k = Math.floor(i / 3) % 5, col = color(n);
      const edge = alpha('shade.ink', 0.4);
      if (k === 4) return { base: CAND.copper, grad: [[0, CAND.copperLight], [0.5, CAND.copper], [1, CAND.copperDark]], shine: 'gloss', edge: alpha('shade.ink', 0.25), ribbon: color('thing.teal') };
      const cream = [[0, '#ffffff'], [0.55, CAND.cream], [1, CAND.creamShade]];
      const pattern = [dots(col), stripes(col, 3), stars(col), band(col)][k];
      return { base: CAND.cream, grad: cream, pattern, shine: 'gloss', edge, ribbon: col };
    },
    rainbow(b, t){ const cols = OBJ.map(n => color(n)); return { base: CAND.cream, grad: [[0, '#ffffff'], [0.55, CAND.cream], [1, CAND.creamShade]], pattern: sweep(t, cols, true), shine: 'gloss', edge: alpha('shade.ink', 0.4), ribbon: color('thing.orange') }; },
    giant(){ return { base: CAND.cream, grad: [[0, '#ffffff'], [0.55, CAND.cream], [1, CAND.creamShade]], pattern: dots(color('thing.teal')), shine: 'gloss', edge: alpha('shade.ink', 0.4), ribbon: color('thing.orange') }; }
  },
  D: {
    title: 'D. Five colours',
    note: 'the three object colours plus two new candidates that also clear 40 delta E: scarlet and lime; the game\'s own cel-shaded balloon, unchanged',
    spec(b){
      const i = idOf(b) % 5; return { base: [color('thing.orange'), color('thing.teal'), color('thing.cocoa'), CAND.scarlet, CAND.lime][i], cel: true };
    },
    rainbow(b, t){ const cols = [color('thing.orange'), color('thing.teal'), color('thing.cocoa'), CAND.scarlet, CAND.lime]; return { base: cols[0], cel: true, sweepCols: cols, t }; },
    giant(){ return { base: CAND.scarlet, cel: true }; }
  }
};

/* a moving set of diagonal bands in the given colours (the rainbow balloon's shimmer) */
function sweep(t, cols, over = false){
  return (c, r) => {
    const n = cols.length * 2, w = r * 3 / n;
    c.save(); c.rotate(-0.6);
    for (let i = -n; i < n * 2; i++){
      const x = -r * 1.6 + ((i * w + t * r * 1.2) % (r * 3.2 + n * w));
      const x2 = x < -r * 3 ? x + r * 3.2 + n * w : x;
      c.fillStyle = cols[((i % cols.length) + cols.length) % cols.length]; c.globalAlpha = over ? 0.95 : 0.55;
      c.fillRect(x2, -r * 2, w, r * 4);
    }
    c.restore(); c.globalAlpha = 1;
  };
}

/* sparkles around a rainbow balloon */
function sparkles(c, r, t){
  c.fillStyle = alpha('earth.snow', 0.95);
  for (let i = 0; i < 4; i++){ const a = i * 1.7 + t * 0.8, d = r * (1.25 + 0.1 * Math.sin(t * 3 + i)); sparkle(c, Math.cos(a) * d, Math.sin(a) * d * 0.9 - r * 0.1, r * (0.12 + 0.05 * Math.sin(t * 5 + i * 2))); }
}

let current = null;
/* put an option on the round: only this instance's balloon drawing changes */
export function install(inst, key){
  current = key;
  const opt = OPTIONS[key];
  inst._balloon = function(c, b, W, H){
    const x = b.x * W, y = b.y * H, r = b.r * H, t = this.t;
    c.save(); c.translate(x, y); c.rotate(b.tilt || 0);
    const br = 1 + Math.sin(t * 2.6 + b.ph) * 0.048;
    c.scale(br, 2 - br);
    const spec = b.kind === 'rainbow' ? opt.rainbow(b, t) : b.giant ? opt.giant(b) : opt.spec(b);
    if (spec.cel){
      /* the game's own cel balloon, in this colour; the rainbow gets a sweep of the five */
      let fill = spec.base;
      if (spec.sweepCols){ fill = c.createLinearGradient(-r, -r, r, r); spec.sweepCols.forEach((col, i, a) => fill.addColorStop(i / (a.length - 1), col)); }
      drawBalloon(c, r, fill);
    } else paint(c, r, spec);
    if (b.kind === 'rainbow') sparkles(c, r, t);
    c.restore();
  };
}

/* a still life: the sky laid out by hand around where the hands are (the round is frozen by the caller) */
export function layout(inst, hands, specials = false){
  const W = innerWidth, H = innerHeight;
  const mk = (x, y, r, ph, extra = {}) => {
    const b = inst._make(x); Object.assign(b, { x, y, r, ph, tilt: 0, age: 1, kind: 'normal', giant: false, str: [] }, extra);
    b.str = Array.from({ length: 9 }, (_, i) => ({ x: x * W + Math.sin(i * 0.8 + ph) * r * H * 0.12, y: y * H + r * H * 1.15 + i * r * H * 0.2 }));
    return b;
  };
  inst.balloons = []; inst.waiting = [];
  const out = [];
  /* (each balloon gets a phase in 0..1: idOf takes its fraction to pick colour and pattern, the breath uses it as an angle) */
  if (specials){
    out.push(mk(0.3, 0.48, 0.425, 0.05, { giant: true }));
    out.push(mk(0.74, 0.34, 0.07, 0.21, { kind: 'rainbow', worth: 5 }));
    out.push(mk(0.9, 0.62, 0.07, 0.41, { kind: 'rainbow', worth: 5 }));
    [[0.62, 0.7, 0.062, 0.12], [0.8, 0.8, 0.07, 0.33], [0.58, 0.22, 0.06, 0.55], [0.93, 0.2, 0.065, 0.77], [0.7, 0.55, 0.055, 0.9], [0.05, 0.85, 0.06, 0.62], [0.52, 0.9, 0.055, 0.47]].forEach(([x, y, r, p]) => out.push(mk(x, y, r, p)));
  } else {
    /* the sky: a loose scatter, plus a rainbow one, and a cluster at each hand */
    [[0.08, 0.2], [0.2, 0.12], [0.33, 0.3], [0.46, 0.14], [0.58, 0.28], [0.71, 0.12], [0.84, 0.26], [0.93, 0.1], [0.14, 0.45], [0.27, 0.62], [0.52, 0.5], [0.66, 0.58], [0.8, 0.5], [0.92, 0.42], [0.1, 0.72], [0.4, 0.78], [0.74, 0.82], [0.9, 0.74]]
      .forEach(([x, y], i) => out.push(mk(x, y, 0.052 + (i % 4) * 0.011, (i * 0.137 + 0.03) % 1)));
    out.push(mk(0.5, 0.4, 0.07, 0.31, { kind: 'rainbow', worth: 5 }));
    hands.forEach((h, hi) => {
      /* three balloons touching, partly behind and beside the orb, so the orb is drawn over balloon colour on every side */
      [[-1.5, -0.4], [1.4, -0.1], [0.1, 1.5], [-0.1, -1.7]].forEach(([dx, dy], i) => { const r = 0.062; out.push(mk(h.x + dx * r * 0.9 / (W / H), h.y + dy * r * 0.95, r, (hi * 0.29 + i * 0.211 + 0.05) % 1)); });
    });
  }
  inst.balloons = out;
  return out.length;
}

/* the players' colours for the still: [blue, pink] or [yellow, green] */
export function colours(names){ return setPlayerColours(names); }
export const orbs = (inst) => [...inst.avatars.feel.orbs.values()].map(e => ({ who: e.who, x: e.hx, y: e.hy }));
