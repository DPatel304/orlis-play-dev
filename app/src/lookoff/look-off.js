/* Look-off: a 31-second Run game (the slice, slice.js) that can be drawn in four graphics styles, switched live. It is a test game for the owner (LABS): "which look do I want, in motion, on the TV,
   while playing". The game is the Run engine (types/run.js) on the slice's route; this file adds only what the look-off needs:

     the switcher    keys 1 to 4 (A flat 2D, B soft 2D, C 3D toy, D 3D soft and cute), Settings > Testing > Look-off style (ui/testing.js), and a small chip at the top of the screen. A switch is made
                     in the middle of a round with no reload: only `game.art` changes, so the round's state (clock, score, every thing in the way) is exactly as it was. A style that cannot be loaded is
                     shown as "not ready" and the game falls back to A (styles.js). 0 restarts the round.
     the juice       the same for every style (ui/juice.js, docs/juice.md): jump squash and stretch (RUN_FX, which a style's runner applies), dust at take-off and landing, a treat's burst and fly-up
                     to the score pill, boing pop-ins for the things that arrive (the engine's moments ask `game.popIn`), a gentle shake when the toy train crosses the bridge, a run bob, confetti in
                     the box. None of it changes what is counted.
     the art         `game.art` is a wrapper round the style's art, so the camera life is applied to the style's stage and the style's `begin` is called once a frame before it.

   The art interface a style implements is in README.md. */
import { createRunGame } from '../games/types/run.js';
import { color } from '../games/assets/palette.js';
import { layoutDocks } from '../games/hud.js';
import * as J from '../ui/juice.js';
import { lookoffStyle, setLookoffStyle } from '../ui/testing.js';
import { sliceRoute, ZONE_IDS, ZONES, BRIDGE_AT, RUN_FX } from './slice.js';
import { art as artA } from './art-a.js';
import { createLooks, KEYS, NAMES, KEY_OF } from './styles.js';

const RH = 0.235, FEET = 0.925;                   /* a runner's height in screen heights, and where the feet are (playroom-art.js) */
const SWEETS = ['touch.bubblegum', 'touch.mint', 'touch.lagoon', 'touch.grape', 'touch.skyBlue'];
const CHIP = { A: 'touch.skyBlue', B: 'touch.bubblegum', C: 'touch.sunflower', D: 'touch.mint' };
const LEAP_LAND = { t0: 0.35, stagger: 0.35, run: 0.9, hop: 1.1 };      /* (tiny-dash-stages.js LEAP: when each runner lands in the toy box) */
const landAt = (i) => ZONES[ZONES.length - 1].t0 + LEAP_LAND.t0 + i * LEAP_LAND.stagger + LEAP_LAND.run + LEAP_LAND.hop;

let boundKeys = null;                              /* the one keydown listener (the latest game's) */

/* the game's own definition: the Run engine on the slice's route, in style A until a style is asked for */
const base = createRunGame({
  id: 'look-off', moods: ['move'], unit: 'points', name: 'Look-off', stars: 1, accent: color('touch.lagoon'),
  moves: ['run', 'jump', 'duck'], fitsLineup: true,
  route: sliceRoute, art: artA
});

const sharedLooks = createLooks();

/* The game, with a registry of styles (the tests pass their own). */
export function createLookOff({ looks = sharedLooks, style = null, preload = true } = {}){
  return { ...base, create(n){ const g = base.create(n); attach(g, { looks, style, preload }); return g; } };
}

function attach(g, { looks, style, preload }){
  const n = g.players;
  const fxOf = (H) => J.createFx({ scale: H / 1080, seed: 7, reduced: false });
  const L = g.lookoff = {
    id: 'A', ready: true, wanted: null, error: null, style: artA, wrapped: null, token: 0, pending: null,
    loop: false, restarts: 0, switches: 0, seen: 0, note: { text: '', t: 99 }, disposed: false,
    fx: fxOf(g.H), fly: J.createFlyUps({ scale: g.H / 1080 }), cam: J.createCameraLife({ W: g.W, H: g.H }), scaleH: g.H,
    last: Array.from({ length: 4 }, () => null), landed: Array.from({ length: 4 }, () => false), shook: [false, false], boost: 0, pillAt: null
  };

  /* ---------- the art: the style's, wrapped ---------- */
  /* the camera life moves the picture by whole pixels and never scales it (a scaled copy of a whole picture costs 20 ms on a machine with no graphics chip: the juice toolkit's own `apply` grows the picture
     to hide its edges). The strip a move leaves bare (a few pixels) is filled by the style's own `edge(c, W, H, x, y, game)` from its baked pictures: reading the canvas back to do it costs 5 ms. */
  const wrapArt = (a) => {
    const stages = {};
    for (const id of ZONE_IDS) stages[id] = (gg, c, W, H) => {
      if (a.begin) a.begin(gg, c, W, H);
      const x = Math.round(L.cam.x), y = Math.round(L.cam.y);
      c.save(); if (x || y) c.translate(x, y); a.stages[id](gg, c, W, H); c.restore();
      if ((x || y) && a.edge) a.edge(c, W, H, x, y, gg);
    };
    return { ...a, stages, raw: a };
  };
  g.art = L.wrapped = wrapArt(artA);

  /* the switcher */
  const apply = (r, asked) => {
    const prev = L.style, fell = !r.ready;
    if (prev && prev !== r.art && typeof prev.dispose === 'function'){ try { prev.dispose(); } catch (e){ /* (a style that fails to clean up must not stop the game) */ } }
    const changed = prev !== r.art;
    L.style = r.art; L.id = r.id; L.ready = r.ready; L.wanted = r.wanted || null; L.error = r.error || null;
    g.art = L.wrapped = wrapArt(r.art);
    if (changed){
      L.switches++;
      queueWarm(r.art, true);
    }
    L.note = fell ? { text: `${asked}  ${NAMES[asked]} is not ready`, t: 0 } : { text: '', t: 99 };
  };
  /* the style's own things made ready: its rooms, and its zones' sprites (a few a frame for a while, so a switch does not drop a frame) */
  const queueWarm = (a, boost) => {
    const q = [];
    if (a.roomsWarm) q.push(...a.roomsWarm(1920, 1080, n));
    if (a.warm) for (const id of ZONE_IDS) q.push(...a.warm(g, id));
    g.warmQ.push(...q);
    if (boost) L.boost = Math.max(L.boost, 120);
  };
  L.set = (id) => {
    if (!KEYS.includes(id)) return Promise.resolve(false);
    const token = ++L.token;
    L.pending = id;
    return looks.loadStyle(id).then((r) => {
      if (token !== L.token) return false;                     /* (a later key press wins) */
      L.pending = null;
      apply(r, id);
      setLookoffStyle(id);
      return r.ready;
    }, () => false);
  };

  /* ---------- the juice ---------- */
  const dxOf = () => (g.art.dxFor ? g.art.dxFor(n, g.W) : 0);
  const feetX = (i) => g.W * 0.5 + dxOf() + g._x(i) * RH * g.H;
  const pillOf = (i) => {
    if (!L.pillAt || L.pillAt.W !== g.W || L.pillAt.H !== g.H){
      const pieces = layoutDocks(g.W, g.H, { score: Array(n).fill(0) }, { players: [...Array(n).keys()] }), at = [];
      for (const p of pieces) if (p.kind === 'score') at[p.player] = [p.rect.x + p.rect.w * 0.78, p.rect.y + p.rect.h / 2];
      L.pillAt = { W: g.W, H: g.H, at };
    }
    return L.pillAt.at[i] || [g.W * 0.1, g.H * 0.06];
  };
  const resize = () => {
    if (Math.abs(g.H - L.scaleH) > 2){ L.scaleH = g.H; L.fx = fxOf(g.H); L.fly = J.createFlyUps({ scale: g.H / 1080 }); L.cam = J.createCameraLife({ W: g.W, H: g.H }); }
  };

  /* a treat: the engine counts it; the burst and the fly-up are the look-off's (the engine's own "+2" pop is held back, the fly-up says it) */
  const treat0 = g._treat.bind(g), pop0 = g._pop.bind(g);
  g._pop = (i, text) => { if (!g._mute) pop0(i, text); };
  g._treat = (i, o) => {
    g._mute = true; try { treat0(i, o); } finally { g._mute = false; }
    const x = feetX(i), y = g.H * (FEET - RH * 0.55), star = o.k === 'star', nm = star ? 'touch.sunflower' : SWEETS[(Math.round(o.at * 7) + i) % 5], [px, py] = pillOf(i);
    L.fx.sparkle(x, y, nm, 14);
    L.fly.spawn(x, y, px, py, { text: '+' + (star ? 1 : 2), colorName: nm, who: i });
  };
  /* a thing arriving: a pop in (never just a fade): 60 RH ahead is where it starts to show */
  g.popIn = (o, rel) => { const z = g.zone, v = z.dist / (z.t1 - z.t0) || 9; return Math.max(0.001, J.boing((60 - rel) / v, 0.42)); };
  /* the runner: the jump's squash and stretch, from take-off through the landing's bounce, about the feet (a style's `runner` reads RUN_FX) */
  const drawRunner0 = g._drawRunner.bind(g);
  g._drawRunner = (c, P, i, o) => {
    const ref = L.last[i];
    if (ref){ const p = J.jumpPose(g.t - ref.t0, ref.dur); RUN_FX.sx = p.sx; RUN_FX.sy = p.sy; RUN_FX.who = i; }
    try { drawRunner0(c, P, i, o); } finally { RUN_FX.sx = 1; RUN_FX.sy = 1; RUN_FX.who = -1; }
  };
  /* what the squash is for runner i right now (a 3D style reads this instead of RUN_FX) */
  L.squash = (i, out = { sx: 1, sy: 1 }) => { const ref = L.last[i]; if (!ref){ out.sx = 1; out.sy = 1; return out; } const p = J.jumpPose(g.t - ref.t0, ref.dur); out.sx = p.sx; out.sy = p.sy; return out; };

  /* after each step: what happened this frame */
  const step0 = g.step.bind(g);
  g.step = (dt, W, H) => {
    step0(dt, W, H);
    resize();
    L.seen = typeof performance !== 'undefined' ? performance.now() : 0;
    L.note.t += dt;
    const t = g.t, fx = L.fx, x0 = g.H * FEET;
    for (let i = 0; i < n; i++){
      const p = g.pl[i], ref = L.last[i];
      if (p.hop && (!ref || ref.t0 !== p.hop.t0)){ L.last[i] = { t0: p.hop.t0, dur: p.hop.dur, up: true }; fx.dust(feetX(i), x0, 0, 'earth.sand', 3); }
      else if (!p.hop && ref && ref.up){ ref.up = false; fx.dust(feetX(i), x0, 0, 'earth.sand', 6); }
      else if (!p.hop && ref && t - ref.t0 > ref.dur + 0.5) L.last[i] = null;
      /* the finish: each runner lands in the toy box with a burst of confetti */
      if (!L.landed[i] && g.zone.id === 'finish' && t >= landAt(i)){ L.landed[i] = true; fx.confetti(g.W * 0.5 + dxOf() + g._lane(i) * 0.55 * RH * g.H, g.H * 0.3, 36); }
    }
    /* the toy train crosses the bridge: a gentle shake as it passes over */
    if (!L.shook[0] && t >= BRIDGE_AT - 0.2){ L.shook[0] = true; L.cam.shake(0.45, 0.55); }
    if (!L.shook[1] && t >= BRIDGE_AT + 0.45){ L.shook[1] = true; L.cam.shake(0.25, 0.4); }
    /* the run bob: the camera bobs while the team runs, a little otherwise */
    L.cam.bob(g.zone.run ? Math.min(1, Math.max(0.35, g.team)) : 0.3);
    L.cam.step(dt); fx.step(dt); L.fly.step(dt);
    /* a loop: the round starts again at its end (a tool's setting) */
    if (L.loop && g.t >= g.R.ROUND - 1e-3) L.restart();
  };

  /* the picture: the style's stage (camera life inside it), then the engine's own, then the juice, then the chip */
  const draw0 = g.draw.bind(g);
  g.draw = (c, W, H) => {
    draw0(c, W, H);
    const m = c.getTransform ? c.getTransform() : null, plain = !m || (m.a === 1 && m.d === 1 && m.e === 0 && m.f === 0 && m.b === 0 && m.c === 0);
    if (plain){ L.fx.draw(c); L.fly.draw(c); }
    chip(c, W, H);
  };

  /* the chip: the style's letter and name, near the top; "not ready" for one that could not be loaded (the game plays on in A) */
  const chip = (c, W, H) => {
    const s = H / 1080, h = 46 * s, id = L.id, shown = L.note.t < 3.5 && L.note.text ? L.note.text : L.pending && L.pending !== L.id ? `${L.pending}  loading...` : `${id}  ${NAMES[id]}`;
    c.save();
    c.font = `700 ${Math.round(24 * s)}px Outfit, ui-rounded, system-ui, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left';
    const tw = c.measureText(shown).width, w = tw + h + 26 * s, x = Math.round(W * 0.7), y = Math.round(10 * s);
    c.globalAlpha = 0.92; c.fillStyle = color('shade.card');
    c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill();
    c.globalAlpha = 1; c.lineWidth = 2.5 * s; c.strokeStyle = color('shade.ink'); c.stroke();
    c.fillStyle = color(CHIP[id] || 'touch.skyBlue'); c.beginPath(); c.arc(x + h / 2, y + h / 2, h * 0.36, 0, Math.PI * 2); c.fill();
    c.fillStyle = color('shade.ink'); c.fillText(shown, x + h + 10 * s, y + h / 2 + 1 * s);
    c.restore();
  };

  /* the warm-up: the art's stills are made ready a few a frame; right after a switch, more */
  const warm0 = g._warm.bind(g);
  g._warm = (c) => { warm0(c); if (L.boost > 0){ L.boost--; for (let k = 0; k < 3; k++){ const f = g.warmQ.shift(); if (f) f(c); } } };

  /* restart: the same game from the start, in the same style (what is kept: the art, the style, the juice's pools) */
  L.restart = () => {
    const fresh = base.create(n); fresh.auto = g.auto;
    for (const k of Object.keys(fresh)) if (k !== 'art' && k !== 'lookoff') g[k] = fresh[k];
    g.art = L.wrapped; L.last.fill(null); L.landed.fill(false); L.shook[0] = L.shook[1] = false; L.fx.clear(); for (const f of L.fly.items) f.on = false; L.restarts++;
    queueWarm(L.style, false);
  };
  L.dispose = () => { L.disposed = true; if (L.style && L.style.dispose) L.style.dispose(); if (boundKeys && boundKeys.L === L) removeKeys(); };

  /* the keys: 1 to 4 choose the style, 0 restarts. Only while this game is being played (stepped in the last second and a half) */
  if (typeof addEventListener === 'function'){
    removeKeys();
    const fn = (e) => onKey(L, e);
    fn.L = L; boundKeys = fn; addEventListener('keydown', fn);
  }

  /* the first style: the setting (A the first time), or the one the caller asks for; B is made ready in the background so the first switch is smooth */
  L.ready0 = L.set(style || lookoffStyle()).then(() => preload && looks.loadStyle('B').then((r) => { if (r.ready && r.art !== L.style) queueWarm(r.art, false); }));
  return g;
}
/* a key press: 1 to 4 choose the style, 0 restarts; only while the game is being played (stepped in the last second and a half), and never with a modifier held */
export function onKey(L, e){
  if (L.disposed || !e || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (typeof performance !== 'undefined' && performance.now() - L.seen > 1500) return false;
  const k = String(e.key);
  for (const id of KEYS) if (k === KEY_OF[id]){ L.set(id); return true; }
  if (k === '0'){ L.restart(); return true; }
  return false;
}
function removeKeys(){ if (boundKeys && typeof removeEventListener === 'function') removeEventListener('keydown', boundKeys); boundKeys = null; }

export default createLookOff();
