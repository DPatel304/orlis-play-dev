/* In-page driver for tools/playtest-shots.mjs: the same scripted bodies (rig.mjs), fed through the app's real tracker (pose._assign), playing
   the real game that is running in the browser. Loaded by the shots script with a dynamic import from the dev server; not used by anything else. */
import { makeWorld, Feeder, resetPose, BRAINS } from './rig.mjs';
import { pose, sizeOf, seated, CLOSE, WATCH_AFTER, headOf } from '../../src/tracking/pose.js';

const lib = { sizeOf, seated, CLOSE, WATCH_AFTER, headOf };
let world = null, feeder = null, ctx = null, brain = null, timer = null, gameId = null, probeTo = null;
/* The Speed check (ui/speedcheck.js): until probe(null), each step of the game (without the bodies) is timed into p.step (ms), and when it began into p.at. */
export function probe(p){ probeTo = p || null; }
/* Play the bodies with a brain of your own (an object with act(ctx, person, now, dt)), in place of the game's, from the next step (Mirror Cubo's stills). */
export function setBrain(b, opts = {}){ brain = b; if (world && opts.noLapse) world.noLapse = true; }

/* The bodies play this round. */
function attach(inst){
  ctx.inst = inst; ctx.game = window.__game();
  const orig = inst.step.bind(inst);
  inst.step = (dt, W, H) => {
    dt = Math.min(dt, 1 / 20); pose.mouse.active = false;
    if (!ctx.game.passive){ world.step(dt, brain, ctx); feeder.step(world, dt); }
    if (!probeTo) return orig(dt, W, H);
    const t0 = performance.now(), r = orig(dt, W, H);        /* (the game's own step only: not the bodies above, which are the rig's) */
    probeTo.step.push(performance.now() - t0); if (probeTo.at) probeTo.at.push(t0);
    return r;
  };
}

/* Make the people, take over the tracker, and (re)start the round with room for four. Returns when the game is being played. */
export async function start({ lineup, seed = 1, id, camera = false, fresh = false }){   /* fresh: this page has been playing other games, so a story (passive) must be started too, not looked for */
  gameId = id; brain = BRAINS[id];
  /* (no camera: the bodies below are the camera. camera: true leaves the real tracker looking at the real camera, as the Speed check's second pass does,
     for its cost only: the bodies still decide who is a player, because they are fed in after it each step) */
  if (!camera) pose.update = () => {};
  resetPose(pose);
  world = makeWorld(lineup, seed, {});
  feeder = new Feeder(pose, lib, { assist: true, cap: 4 });
  /* (the game asked for, not the one on screen now: the Speed check plays one game after another in the same page) */
  const wanted = (await import('../../src/games/index.js')).byId(id);
  ctx = { inst: null, world, game: wanted || (window.__game ? window.__game() : null) };
  pose.on = true; pose.ready = true; pose.scripted = true;      /* (these bodies never put a hand up to join: ui/join-in.js) */
  const passive = !!(ctx.game && ctx.game.passive);
  clearInterval(timer);
  /* until the round starts the people just stand in view (the line-up screen, the 3-2-1) */
  timer = setInterval(() => { if (!ctx.inst && !passive){ world.step(1 / 30, null, null); feeder.step(world, 1 / 30); } }, 33);
  for (let i = 0; i < 40; i++){ world.step(1 / 30, null, null); feeder.step(world, 1 / 30); }
  const old = window.__round();
  /* (a story is passive: no camera, nobody to count: the round the address started is the one to look at) */
  if (!passive || fresh) window.__go.toGame(fresh ? wanted : window.__game() || (await import('../../src/games/index.js')).byId(id));
  /* wait for a new round */
  await new Promise((res, rej) => {
    if (passive && !fresh){ const w0 = setInterval(() => { if (window.__round() && window.__mode() === 'play'){ clearInterval(w0); res(); } }, 50); return; }
    const t0 = performance.now();
    const w = setInterval(() => {
      const inst = window.__round();
      /* (toGame leaves a round that is already playing alone, as when the address started it before this ran: take that one after a moment) */
      if (inst && window.__mode() === 'play' && (inst !== old || performance.now() - t0 > 2000)){ clearInterval(w); res(); }
      else if (performance.now() - t0 > 30000){ clearInterval(w); rej(new Error('round never started, mode ' + window.__mode())); }
    }, 50);
  });
  const inst = window.__round();
  clearInterval(timer); attach(inst);
  /* (the window on the game plays a round of its own first (0230): when the real one takes its place, the bodies go with it) */
  if (!passive) timer = setInterval(() => { const r = window.__round(), g = window.__game(); if (r && r !== ctx.inst && g && g.id === ctx.game.id) attach(r); }, 33);
  return { players: inst.players, mode: window.__mode() };
}

/* run the game forward by `secs` seconds without waiting for it (30 fps steps, the bodies playing) */
export function ff(secs, until = null){
  const inst = ctx.inst; let n = 0;
  for (let i = 0; i < Math.round(secs * 30); i++){
    inst.step(1 / 30, window.innerWidth, window.innerHeight); n++;
    if (inst.over || (until && until(inst))) break;
  }
  return { steps: n, t: inst.t, over: !!inst.over };
}
export const state = () => ({ t: ctx.inst && ctx.inst.t, score: ctx.inst && ctx.inst.score && ctx.inst.score.slice(0, 4), present: pose.players.map(p => p.present), mode: window.__mode() });

/* the middle of a round: a moment worth a picture (a freeze, a flap, a card), after a time that suits the game */
const MID = {
  'pop-party': [53, null], 'sky-painter': [50, (g) => !g.alive && g.covered > 0.4 && g.covered < 0.7], 'sleepy-bear': [70, (g) => g.phase === 'freeze' && g.inPhase > 1.5], 'leaf-pile': [100, null],
  'stack-it-high': [90, null], 'animal-gym': [70, (g) => g.move === 'flap' && g.segT > 4], 'keep-it-up': [32, null], 'rocket-race': [58, null], 'ptero-flight': [45, null],
  'save-the-harvest': [20, (g) => g.phase === 'move' && g.pt > 1.2 && g.kind !== 'raven']
};
export function toMid(){
  const [t, pred] = MID[gameId] || [60, null], inst = ctx.inst;
  ff(Math.max(0, t - inst.t));
  if (pred) ff(40, pred);
  return state();
}
/* the finale of a game that has one worth a picture on its own (Pop Party's balloon storm, from 1:15 of its 90 s round) */
const FINALE_AT = { 'pop-party': 80, 'keep-it-up': 82, 'rocket-race': 95 };
export function toFinale(){
  const t = FINALE_AT[gameId];
  if (t == null) return null;
  ff(Math.max(0, t - ctx.inst.t));
  return state();
}
/* nearly the end (or the end, for a game that ends itself) */
export function toEnd(){
  const inst = ctx.inst, game = ctx.game;
  if (game.endless) ff(420, (g) => g.over || g.phase === 'end' || g.win);
  else ff(Math.max(0, game.secs - 2 - inst.t));
  return state();
}

/* Sky Painter's covers, for the shots: this cover (and picture) from the start. Returns the share of the paper in each layer (the last: clear). */
export function skyFresh(id, which = 0){
  const g = ctx.inst; g.t = 3; g.over = false; g.which = which; g.useCover(id); g.step(1 / 30, window.innerWidth, window.innerHeight);
  return skyShares(g);
}
export function skyShares(g = ctx.inst){
  const a = [0, 0, 0, 0]; let n = 0;
  for (let c = 0; c < g.wear.length; c++) if (!g.out[c]){ n++; a[g.layerOf(g.wear[c])]++; }
  return a.map(v => Math.round(v / n * 100) / 100);
}
/* run forward until the first layer is still on much of the paper, the second and third are showing through, and a first bit of the picture is clear */
export function skyMid(){
  const g = ctx.inst;
  const ok = (gg) => { const s = skyShares(gg); return s[0] >= 0.1 && s[1] + s[2] >= 0.2 && s[3] >= 0.025 && s[3] < 0.3; };
  const r = ff(240, ok);
  return { ...r, cover: g.cover.id, done: g.done, shares: skyShares(g), alive: g.alive };
}
/* ... and until the picture has been uncovered and has been alive for a moment */
export function skyDone(){
  const g = ctx.inst;
  const r = ff(400, (gg) => gg.alive > 1.2);
  return { ...r, cover: g.cover.id, done: g.done, shares: skyShares(g), alive: g.alive };
}

/* Bodies without a game (the camera check, the line-up, the pause card): the people stand in view and the real tracker sees them. Use window.__go.* to go
   to a screen. lineup: 1c, 1a, 4c, 4m ... (rig.mjs LINEUPS). Returns who the tracker let in. */
export function bodies({ lineup = '1c', seed = 1 } = {}){
  pose.update = () => {};
  resetPose(pose);
  world = makeWorld(lineup, seed, {});
  feeder = new Feeder(pose, lib, { assist: true, cap: 4 });
  pose.on = true; pose.ready = true;
  clearInterval(timer);
  timer = setInterval(() => { world.step(1 / 30, null, null); feeder.step(world, 1 / 30); }, 33);
  for (let i = 0; i < 40; i++){ world.step(1 / 30, null, null); feeder.step(world, 1 / 30); }
  return pose.players.map(p => p.present);
}
/* The bodies keep moving after the round (the results stage's avatars copy them, 0088; tools/results-stage-shots.mjs): the same people, each waving both arms up in turn
   (cheer: true) or standing as the idle stance has them. Call it once a picture, with the seconds that went by. */
const CHEER = { act(ctx, p, now){
  const up = Math.sin(now * 4.5 + p.idx * 1.7) > 0, headTop = p.J.topY ?? p.J.shY - 0.1, sh = p.J.shY, R = p.armLen * p.k;
  p.L.goal(p.J.lSh.x - 0.02, up ? headTop - R * 0.5 : sh + R * 0.55, now); p.R.goal(p.J.rSh.x + 0.02, up ? sh + R * 0.55 : headTop - R * 0.5, now);
} };
export function live(dt, cheer = true){
  if (!world) return;
  world.step(dt, cheer ? CHEER : null, ctx); feeder.step(world, dt);
}
/* everyone walks out of the picture */
export function nobody(){ clearInterval(timer); pose.scripted = false; resetPose(pose); pose.players.forEach(p => { p.present = false; }); }
