/* The art object of a 3D look, made from a look's data (looks.js): what art-c.js and art-d.js export. It is the Run engine's `art` contract (types/run.js):
     stages[zoneId](game, c, W, H)   the picture of a zone: ONE offscreen WebGL canvas is rendered and copied onto the game's 2D canvas `c`. The runners are the engine's own: the stage calls `game._drawRunner`, and
                                     `runner(...)` below RECORDS where and how each one stands, so every pose, hop, bump wobble and ghost fade the engine works out is the one drawn; the 3D scene then draws them.
     runner(c, P, x, Z, look, t, pose, air, scale)   records a runner for this frame (or, with no frame going, draws a flat stand-in)
     dxFor(n, W), warmPoses, roomsWarm, zoneStep      as the contract says
   and the two extras: `begin(game, c, W, H)` (once a frame before the stages; the stages do it themselves if nobody did) and `dispose()` (free the WebGL when the owner switches away; a later draw makes it again).
   FAILS SOFT: with no WebGL (or a lost context) the stages paint a plain placeholder room and the runners as flat blocks, and never throw. */
import { Director } from './director.js';
import { FLAT, project } from './mapping.js';
import { color } from '../../games/assets/palette.js';
import { PLAYER_COLORS } from '../../tracking/pose-shared.js';
import { crew } from '../../ui/crew.js';

const TAU = Math.PI * 2;
const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
export const DX4 = 70;
export const dxFor = (n, W = 1920) => n >= 4 ? DX4 * W / 1920 : 0;
/* the start's tumble out of the crayon box and the finish's leap into the toy box (the old look's timings: tiny-dash-stages.js) */
export const TUMBLE = { t0: 0.7, per: 1.5, stagger: 0.28, mouthX: -4.85, mouthH: 1.1, boxS: 8.0 };
export const LEAP = { t0: 0.35, stagger: 0.35, run: 0.9, hop: 1.1, from: 3.0, land: 7.0, stand: 1.15 };

export function createArt(look){
  let D = null, frame = null, cur = 0, fbSize = { W: 1920, H: 1080 };
  const options = { antialias: true };
  const ensure = (W, H) => {
    if (!D || D.disposed) D = new Director(look, options);
    if (!D.renderer && !D.dead){ D.initGL(W, H); if (D.renderer && art._quality) D.setQuality(...art._quality); }
    return D.renderer ? D : null;
  };

  /* one runner of this frame */
  function runner(c, P, x, Z, lk, t, pose, air, scale){
    if (frame && frame.on){ frame.recs.push({ ri: cur, X: x, Z, look: lk, t, pose, air: air || 0, scale: scale || 1, alpha: c && c.globalAlpha != null ? c.globalAlpha : 1, rot: 0 }); return; }
    flatRunner(c, x, Z, lk, air, scale);
  }
  /* the stand-in: a flat block person where the 3D runner would be (no WebGL) */
  function flatRunner(c, x, Z, lk, air, scale = 1){
    if (!c) return;
    const { W, H } = fbSize, f = project(FLAT, W, H, x, air || 0, Z), u = (H * 0.235) * scale * FLAT.dist / f.depth, nm = 'fav.' + ((lk && lk.colour) || 'sky');
    c.fillStyle = color('shade.shadow'); c.globalAlpha *= 0.25; c.beginPath(); c.ellipse(f.x, f.y + (air || 0) * u, u * 0.4, u * 0.07, 0, 0, TAU); c.fill(); c.globalAlpha /= 0.25;
    c.fillStyle = color(nm, 'shade'); c.fillRect(f.x - u * 0.3, f.y - u * 0.3, u * 0.6, u * 0.3);
    c.fillStyle = color(nm); c.fillRect(f.x - u * 0.22, f.y - u * 0.62, u * 0.44, u * 0.34); c.fillRect(f.x - u * 0.32, f.y - u * 1.0, u * 0.64, u * 0.42);
  }
  function placeholder(game, c, W, H){
    fbSize = { W, H };
    c.fillStyle = color('zone.rugWall'); c.fillRect(0, 0, W, H * 0.5);
    c.fillStyle = color('zone.rugWood'); c.fillRect(0, H * 0.5, W, H * 0.5);
    c.fillStyle = color('zone.rugTeal'); c.beginPath(); c.moveTo(W * 0.46, H * 0.5); c.lineTo(W * 0.54, H * 0.5); c.lineTo(W * 0.9, H); c.lineTo(W * 0.1, H); c.closePath(); c.fill();
    c.fillStyle = color('shade.inkSoft'); c.font = '600 ' + Math.round(H * 0.03) + 'px sans-serif'; c.textAlign = 'center'; c.fillText(look.name + ' needs WebGL', W / 2, H * 0.1);
    for (let i = 0; i < game.players; i++){ cur = i; game._drawRunner(c, null, i); }
  }

  /* the start's tumble (a runner turning over out of the crayon box) and the finish's leap: runners the stage places itself */
  function special(game, i, u){
    const id = game.zone.id, n = game.players, lane = game._lane(i), t = game.t, away = game._ghost(i), alpha = away ? 0.35 : 1;
    if (id === 'start' && t < TUMBLE.t0 + TUMBLE.per + TUMBLE.stagger * (n - 1) + 0.05){
      const s = (t - TUMBLE.t0 - i * TUMBLE.stagger) / TUMBLE.per;
      if (s < 0) return 'hide';
      if (s < 1){
        const e = smooth(s), relBox = TUMBLE.boxS - game.z, X = TUMBLE.mouthX + (lane - TUMBLE.mouthX) * e, rel = relBox * (1 - e), air = 0.6 + (TUMBLE.mouthH - 0.6) * (1 - e) + 2.3 * Math.sin(Math.PI * s) * (1 - 0.3 * e);
        return { ri: i, X, Z: rel, look: frameLook(game, i), t: 0.4, pose: 'hop', air, scale: 1, alpha, rot: TAU * 2 * smooth(Math.min(1, s * 1.15)) };
      }
    }
    if (id === 'finish'){
      const s0 = u - (LEAP.t0 + i * LEAP.stagger), lk = frameLook(game, i);
      let X = lane, Z = 0, air = 0, pose = 'stand', tt = 0.3;
      if (s0 >= 0 && s0 < LEAP.run){ Z = LEAP.from * smooth(s0 / LEAP.run); pose = 'stomp'; tt = game.pl[i].clk + s0; }
      else if (s0 >= LEAP.run){
        const hf = (s0 - LEAP.run) / LEAP.hop, e = smooth(Math.min(1, hf));
        Z = LEAP.from + (LEAP.land - LEAP.from) * e; X = lane * (1 - 0.45 * e);
        if (hf < 1){ air = LEAP.stand * e + 2.6 * Math.sin(Math.PI * hf); pose = 'hop'; tt = hf * 0.8; }
        else { air = LEAP.stand + 0.1 * Math.abs(Math.sin((u + i * 0.3) * 6)); pose = 'cheer'; tt = u + i * 0.2; }
      }
      return { ri: i, X, Z, look: lk, t: tt, pose, air, scale: 1, alpha, rot: 0 };
    }
    return null;
  }
  /* the engine's own look for runner i (the same call _drawRunner makes) */
  const frameLook = (game, i) => crew.lookOf(i);

  function begin(game, c, W, H){
    fbSize = { W, H };
    frame = { game, stamp: game.t, W, H, recs: [], on: false };
    ensure(W, H);
  }
  function stage(game, c, W, H){
    if (!frame || frame.game !== game || frame.stamp !== game.t) begin(game, c, W, H);
    const d = ensure(W, H);
    if (!d){ frame = null; return placeholder(game, c, W, H); }
    const n = game.players, u = game.t - game.zone.t0;
    frame.on = true; frame.recs.length = 0;
    for (let i = 0; i < n; i++){
      const sp = special(game, i, u);
      if (sp === 'hide') continue;
      if (sp){ frame.recs.push(sp); continue; }
      cur = i; game._drawRunner(c, null, i);
    }
    frame.on = false;
    d.update(game, W, H, frame.recs, dxFor(n, W));
    const ok = d.render(c, W, H);
    frame = null;
    if (!ok) placeholder(game, c, W, H);
  }
  /* the finish's bursts in the 2D juice layer (drawn over the 3D by the engine), at the screen spot of the toy box */
  function zoneStep(game){
    if (game.zone.id !== 'finish' || !game.j) return;
    const u = game.t - game.zone.t0, n = game.players, W = game.W, H = game.H, dx = dxFor(n, W);
    if (!game._landed) game._landed = {};
    for (let i = 0; i < n; i++) if (!game._landed[i] && u >= LEAP.t0 + i * LEAP.stagger + LEAP.run + LEAP.hop){
      game._landed[i] = 1;
      const p = project(look.cam, W, H, game._lane(i) * 0.55, 3.2, LEAP.land); p.x += dx;
      game.j.burst(p.x, p.y, PLAYER_COLORS[i], 12, 1.0);
    }
  }

  const known = ['start', 'rug', 'bridge', 'train', 'city', 'bed', 'float', 'shelf', 'slide', 'dash', 'finish'];
  const stages = new Proxy(Object.fromEntries(known.map(k => [k, stage])), { get: (t, k) => t[k] || stage });
  const art = {
    id: look.id, name: look.name, look, stages, runner, dxFor, warmPoses: Object.fromEntries(known.map(k => [k, []])),
    roomsWarm: (W = 1920, H = 1080) => [() => { const d = ensure(W, H); if (d) d.renderer.compile(d.scene, d.camera); }],
    zoneStep, begin, configure(o){ Object.assign(options, o); },
    dispose(){ if (D){ D.dispose(); D = null; } frame = null; },
    setQuality(t, lock = true){ if (D) D.setQuality(t, lock); else art._quality = [t, lock]; },
    info(){ return D ? D.info() : null; },
    get director(){ return D; }
  };
  return art;
}
